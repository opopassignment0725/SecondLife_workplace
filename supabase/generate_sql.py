"""Export reviewed PostgreSQL DDL and fictional fixtures; never connects to a database."""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'supabase/scripts'))
from generate_schema import generate
from schema_contract import validate_schema, validate_data
from malaysia_data import DATA
from business_validation import validate_business_data


def literal(value, kind):
    if value is None:
        return 'NULL'
    if kind in ('Boolean', 'Integer', 'Decimal'):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def artifacts():
    contract, schema = validate_schema()
    validate_data(DATA)
    validate_business_data(DATA)
    ddl, _ = generate()
    blocks = {table: block for block, table in
              re.findall(r'(CREATE TABLE (\w+) \(.*?\n\);)', ddl, re.S)}
    assert set(blocks) == set(contract)
    files = {}
    manifest = []
    seeds = []
    seen = set()
    for position, (table, fields) in enumerate(contract.items(), 1):
        parents = {f['ref'][0] for f in fields.values() if f['ref']}
        if not parents <= seen:
            raise ValueError(f'Dependency order is invalid for {table}')
        seen.add(table)
        create_path = f'tables/create_table_{table}.sql'
        seed_path = f'seeds/insert_mock_data_{table}.sql'
        files[create_path] = (f'-- {position:02d}. {table}; fresh install only. PostgreSQL unquoted names fold to lowercase.\n'
                              'SET search_path TO public;\n' + blocks[table] + '\n')
        columns = list(fields)
        rows = ["(" + ', '.join(literal(row[n], fields[n]['kind']) for n in columns) + ")"
                for row in DATA[table]]
        sql = (f'-- {position:02d}. {table}: {len(rows)} fictional rows. Insert once into an empty fixture database.\n'
               f'INSERT INTO public.{table} ({", ".join(columns)}) VALUES\n' + ',\n'.join(rows) + ';\n')
        files[seed_path] = sql
        seeds.append(sql)
        manifest.append(dict(order=position, entity=table, rows=len(rows), create=create_path, insert=seed_path))
    files['001_create_all.sql'] = ddl
    files['002_insert_all_mock_data.sql'] = ('-- Fictional historical Malaysia fixture; not live accounts or payment transactions.\n'
        '-- Duplicate keys fail intentionally; the entire seed transaction rolls back.\nBEGIN;\n'
        'SET LOCAL search_path TO public;\nSET LOCAL standard_conforming_strings TO on;\n'
        + '\n'.join(seeds) + '\nCOMMIT;\n')
    files['supplementary_indexes.sql'] = (ROOT / 'supabase/v1_Database_Integrity.sql').read_text(encoding='utf-8')
    files['manifest.json'] = json.dumps(manifest, indent=2) + '\n'
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check all generated files without changing them')
    args = parser.parse_args()
    files = artifacts()
    for name, content in files.items():
        path = OUT / name
        if args.check:
            if not path.is_file() or path.read_text(encoding='utf-8') != content:
                raise ValueError(f'Generated file missing or stale: {name}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding='utf-8')
    for folder, pattern in [('tables', 'create_table_*.sql'), ('seeds', 'insert_mock_data_*.sql')]:
        if len(list((OUT / folder).glob(pattern))) != 19:
            raise ValueError(f'Expected exactly 19 SQL files in {folder}')
    print(f'{"Checked" if args.check else "Generated"}: 19 CREATE files, 19 INSERT files; '
          f'{sum(map(len, DATA.values()))} fixture rows; no database access.')


if __name__ == '__main__':
    main()
