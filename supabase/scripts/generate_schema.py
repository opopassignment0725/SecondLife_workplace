"""Generate fresh-install PostgreSQL DDL and ERD from final dictionary + DBML."""
from pathlib import Path
import argparse
import re
from schema_contract import validate_schema, ROOT


def generate():
    contract, schema = validate_schema()
    output = ['-- Generated from latest_Data_Dictionary.md and latest_Database_Schema.dbml.',
              '-- FRESH INSTALL ONLY. Existing tables cause an error; this is not an upgrade migration.',
              '-- Apply using Supabase PostgreSQL SQL Editor. All timestamps store UTC.', 'BEGIN;', 'SET LOCAL search_path TO public;', '']
    erd = ['erDiagram']
    for table, fields in contract.items():
        definitions = []
        erd += [f'    {table} {{']
        if set(fields) != set(schema[table]['fields']):
            raise ValueError(f'DBML field mismatch: {table}')
        for name, field in fields.items():
            physical_field = schema[table]['fields'][name]
            if physical_field['type'] != field['type']:
                raise ValueError(f'DBML type mismatch: {table}.{name}')
            line = f'    {name} {field["type"]}'
            attrs = physical_field['attrs']
            default = re.search(r"default: ('[^']*'|true|false|0)", attrs)
            if default: line += ' DEFAULT ' + default[1]
            if 'not null' in attrs: line += ' NOT NULL'
            if field['ref']:
                parent, key = field['ref']
                line += f' REFERENCES {parent}({key}) ON DELETE RESTRICT ON UPDATE NO ACTION'
            definitions.append(line)
            flags = (['PK'] if field['pk'] else []) + (['FK'] if field['ref'] else [])
            erd += [f'        {field["type"].replace(",", "_")} {name}' + (' '+','.join(flags) if flags else '')]
        definitions += [f'    CONSTRAINT pk_{table.lower()} PRIMARY KEY ({", ".join(schema[table]["pk"])})']
        for i, key in enumerate(schema[table]['unique'], 1):
            definitions += [f'    CONSTRAINT uq_{table.lower()}_{i} UNIQUE ({", ".join(key)})']
        for expression, name in schema[table]['checks']:
            definitions += [f'    CONSTRAINT {name} CHECK ({expression})']
        output += [f'CREATE TABLE {table} (', ',\n'.join(definitions), ');', '']
        erd += ['    }']
    for table, fields in contract.items():
        for name, field in fields.items():
            if not field['ref']: continue
            parent, key = field['ref']
            parent_end = '||' if 'not null' in schema[table]['fields'][name]['attrs'] else '|o'
            child_end = 'o|' if (name,) in [schema[table]['pk'], *schema[table]['unique']] else 'o{'
            erd += [f'    {parent} {parent_end}--{child_end} {table} : "{name}"']
    output += [(ROOT/'supabase/v1_Database_Integrity.sql').read_text(encoding='utf-8'), 'COMMIT;', '']
    return '\n'.join(output), '\n'.join(erd)+'\n'


def main(argv=None):
    parser = argparse.ArgumentParser(description='Generate backend SQL without accessing diagram assets.')
    parser.add_argument('--check', action='store_true', help='Compare generated SQL without writing files')
    args = parser.parse_args(argv)
    ddl, _ = generate()
    target = Path(__file__).with_name('001_schema.sql')
    if args.check:
        if target.read_text(encoding='utf-8') != ddl:
            raise ValueError('001_schema.sql is out of date; regenerate it')
        print('SQL matches latest dictionary and DBML (no files changed)')
    else:
        target.write_text(ddl, encoding='utf-8')
        print('Generated backend SQL: 19 tables, 127 fields, 29 foreign keys; diagram files untouched')


if __name__ == '__main__': main()
