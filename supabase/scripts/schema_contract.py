"""Read the final dictionary; DBML supplies explicit physical integrity rules."""
import re
from pathlib import Path
from decimal import Decimal
from datetime import datetime

ROOT = Path(__file__).resolve().parents[2]
DICTIONARY = ROOT / 'supabase/schema/latest_Data_Dictionary.md'
DBML = ROOT / 'supabase/schema/latest_Database_Schema.dbml'


def dictionary():
    result = {}
    table = None
    for line in DICTIONARY.read_text(encoding='utf-8').splitlines():
        heading = re.fullmatch(r'### \*\*(\w+)\*\*\s*', line)
        if heading:
            table = heading[1]
            result[table] = {}
        if table and line.startswith('| '):
            cells = [re.sub(r'\\(.)', r'\1', x.strip()) for x in line.strip('| ').split('|')]
            if len(cells) != 6 or cells[1] not in {'Text', 'Integer', 'Decimal', 'Boolean', 'Date / Time'}:
                continue
            name, kind, fmt, size, description, example = cells
            name = name.rstrip('*')
            dtype = {'Integer': 'integer', 'Boolean': 'boolean', 'Date / Time': 'timestamp'}.get(kind)
            if kind == 'Text':
                dtype = 'text' if size == 'N/A' else f'varchar({size})'
            if kind == 'Decimal':
                dtype = f'decimal({size})'
            ref = re.search(r'References (\w+)\.([a-z_]+)', description)
            prefix = re.fullmatch(r'([A-Z]+?)NNNN', fmt)
            result[table][name] = dict(kind=kind, format=fmt, size=size, type=dtype,
                description=description, example=example, pk='PK' in description,
                unique=bool(re.search(r'\bunique\b', description, re.I)) and 'Unique identifier' not in description, ref=ref.groups() if ref else None,
                pattern=f'{prefix[1]}[0-9]{{4}}' if prefix else None)
    if len(result) != 19 or sum(map(len, result.values())) != 128:
        raise ValueError('Unexpected final dictionary shape')
    return result


def physical():
    source = DBML.read_text(encoding='utf-8')
    result = {}
    for table, block in re.findall(r'(?ms)^Table (\w+) \{\n(.*?)^\}', source):
        fields = {m[0]: dict(type=m[1], attrs=m[2]) for m in re.findall(
            r'^  ([a-z_]+) ([a-z]+(?:\([\d,]+\))?) \[([^\]]+)\]', block, re.M)}
        checks = re.findall(r"`([^`]+)` \[name: '([^']+)'\]", block)
        keys = [tuple([n]) for n, f in fields.items() if 'unique' in f['attrs']]
        keys += [tuple(x.strip() for x in cols.split(',')) for cols in re.findall(r'\(([^)]+)\) \[unique\]', block)]
        pk = tuple(n for n, f in fields.items() if 'pk' in f['attrs'])
        if not pk:
            pk = tuple(re.search(r'\(([^)]+)\) \[pk\]', block)[1].replace(' ', '').split(','))
        result[table] = dict(fields=fields, checks=checks, unique=keys, pk=pk)
    return result


def validate_schema():
    """Fail before generation if the dictionary and declared DBML diverge."""
    contract, schema = dictionary(), physical()
    if set(contract) != set(schema):
        raise ValueError('DBML table set differs from dictionary')
    for table, fields in contract.items():
        if set(fields) != set(schema[table]['fields']):
            raise ValueError(f'DBML fields differ: {table}')
        if tuple(n for n, f in fields.items() if f['pk']) != schema[table]['pk']:
            raise ValueError(f'DBML primary key differs: {table}')
        for name, field in fields.items():
            if field['type'] != schema[table]['fields'][name]['type']:
                raise ValueError(f'DBML type differs: {table}.{name}')
            if field['unique'] and (name,) not in [schema[table]['pk'], *schema[table]['unique']]:
                raise ValueError(f'DBML uniqueness missing: {table}.{name}')
            if field['pattern'] and not field['ref']:
                expected = f"{name} ~ '^{field['pattern']}$'"
                if expected not in {expr for expr, _ in schema[table]['checks']}:
                    raise ValueError(f'DBML format check missing: {table}.{name}')
    declared = set(re.findall(r'^Ref: (\w+)\.([a-z_]+) > (\w+)\.([a-z_]+)', DBML.read_text(encoding='utf-8'), re.M))
    expected = {(t, n, *f['ref']) for t, fs in contract.items() for n, f in fs.items() if f['ref']}
    if declared != expected:
        raise ValueError('DBML foreign keys differ from dictionary')
    return contract, schema


def validate_data(data):
    contract, schema = validate_schema()
    if set(data) != set(contract):
        raise ValueError('Seed table set differs from final dictionary')
    for table, fields in contract.items():
        if set(fields) != set(schema[table]['fields']):
            raise ValueError(f'DBML fields differ: {table}')
        for name, field in fields.items():
            if field['type'] != schema[table]['fields'][name]['type']:
                raise ValueError(f'DBML type differs: {table}.{name}')
        for record in data[table]:
            if set(record) != set(fields):
                raise ValueError(f'Seed fields differ: {table}')
            for name, field in fields.items():
                value = record[name]
                if value is None:
                    if 'not null' in schema[table]['fields'][name]['attrs']:
                        raise ValueError(f'Required field: {table}.{name}')
                    continue
                if field['pattern'] and not re.fullmatch(field['pattern'], value):
                    raise ValueError(f'Invalid ID format: {table}.{name}')
                if field['kind'] == 'Text' and field['size'] != 'N/A' and len(value) > int(field['size']):
                    raise ValueError(f'Text too long: {table}.{name}')
                if field['kind'] == 'Integer':
                    if not re.fullmatch(r'-?[0-9]+', str(value)) or not -2147483648 <= int(value) <= 2147483647:
                        raise ValueError(f'Invalid integer: {table}.{name}')
                if field['kind'] == 'Decimal':
                    p, s = map(int, field['size'].split(','))
                    number = Decimal(value)
                    if not number.is_finite() or abs(number) >= Decimal(10) ** (p-s) or number != number.quantize(Decimal(10) ** -s):
                        raise ValueError(f'Invalid decimal: {table}.{name}')
                if field['kind'] == 'Boolean' and value not in ('TRUE', 'FALSE'):
                    raise ValueError(f'Invalid boolean: {table}.{name}')
                if field['kind'] == 'Date / Time':
                    if datetime.strptime(value, '%Y-%m-%d %H:%M:%S').strftime('%Y-%m-%d %H:%M:%S') != value:
                        raise ValueError(f'Invalid timestamp: {table}.{name}')
                if field['ref']:
                    parent, key = field['ref']
                    if value not in {r[key] for r in data[parent]}:
                        raise ValueError(f'Unresolved FK: {table}.{name}')
            # Simple declared enum domains are read from DBML, not duplicated.
            for expression, _ in schema[table]['checks']:
                domain = re.fullmatch(r"([a-z_]+) IN \(([^)]+)\)", expression)
                if domain and record[domain[1]] is not None:
                    if record[domain[1]] not in re.findall(r"'([^']+)'", domain[2]):
                        raise ValueError(f'Invalid domain: {table}.{domain[1]}')
        for keys in [schema[table]['pk'], *schema[table]['unique']]:
            values = [tuple(r[k] for k in keys) for r in data[table] if all(r[k] is not None for k in keys)]
            if len(values) != len(set(values)):
                raise ValueError(f'Duplicate key: {table}.{keys}')
    defaults = [r['user_id'] for r in data['Addresses'] if r['is_default'] == 'TRUE']
    revisions = [r['line_revision'] for r in data['CartItems']]
    if len(defaults) != len(set(defaults)) or len(revisions) != len(set(revisions)):
        raise ValueError('Supplementary unique index conflict')
