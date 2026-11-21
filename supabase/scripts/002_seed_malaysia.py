"""Insert the reviewed fictional Malaysia sample into Supabase PostgreSQL.

Run from backend: ./.venv/Scripts/python.exe seed/002_seed_malaysia.py --apply
No SQL schema is created here. A failure rolls the entire transaction back.
"""

import argparse
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'backend'))
from schema_contract import validate_data as validate_contract, dictionary, physical
from datetime import datetime
from decimal import Decimal

from sqlalchemy import MetaData, Table, inspect
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.sql.sqltypes import Boolean, DateTime, Integer, Numeric

from app.config import Settings
from app.database import build_engine, build_session_factory
from malaysia_data import DATA
from business_validation import validate_business_data


def validate_data():
    validate_contract(DATA)
    validate_business_data(DATA)


def typed_value(column, value):
    if value is None:
        return None
    if isinstance(column.type, Boolean):
        if value not in ("TRUE", "FALSE"):
            raise ValueError("Invalid boolean")
        return value == "TRUE"
    if isinstance(column.type, Integer):
        return int(value)
    if isinstance(column.type, Numeric):
        return Decimal(value)
    if isinstance(column.type, DateTime):
        return datetime.fromisoformat(value)
    return value


def main(argv=None):
    parser = argparse.ArgumentParser(description="Validate or insert the fictional Malaysia fixture.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--validate-only', action='store_true', help='Validate locally without database access (default)')
    mode.add_argument('--apply', action='store_true', help='Insert all fixture rows in one database transaction')
    args = parser.parse_args(argv)
    validate_data()
    if not args.apply:
        print("Validated 19 tables against final dictionary (no database access)")
        return
    engine = build_engine(Settings())
    if engine is None:
        raise RuntimeError("Set DATABASE_URL in backend/.env")
    SessionLocal = build_session_factory(engine)
    inserted = {}
    try:
        with SessionLocal.begin() as session:
            metadata = MetaData()
            contract, schema = dictionary(), physical()
            inspector = inspect(session.connection())
            # Verify all 19 tables before any insert. Fresh-install DDL is not an upgrade.
            for table_name, fields in contract.items():
                columns = inspector.get_columns(table_name.lower(), schema="public")
                if {c['name'] for c in columns} != set(fields):
                    raise ValueError(f"Database schema is outdated: {table_name}")
                for col in columns:
                    expected = fields[col['name']]['type'].replace('decimal', 'numeric')
                    actual = str(col['type']).lower().replace(' ', '')
                    if actual != expected:
                        raise ValueError(f"Database type mismatch: {table_name}.{col['name']}")
                    required = 'not null' in schema[table_name]['fields'][col['name']]['attrs']
                    if col['nullable'] == required:
                        raise ValueError(f"Database nullability mismatch: {table_name}.{col['name']}")
                actual_pk = tuple(inspector.get_pk_constraint(table_name.lower(), schema='public')['constrained_columns'])
                if actual_pk != schema[table_name]['pk']:
                    raise ValueError(f"Database primary key mismatch: {table_name}")
                unique_keys = {tuple(c['column_names']) for c in inspector.get_unique_constraints(table_name.lower(), schema='public')}
                if not set(schema[table_name]['unique']) <= unique_keys:
                    raise ValueError(f"Database unique constraints are outdated: {table_name}")
                checks = {c['name'] for c in inspector.get_check_constraints(table_name.lower(), schema='public')}
                if not {name for _, name in schema[table_name]['checks']} <= checks:
                    raise ValueError(f"Database constraints are outdated: {table_name}")
                foreign_keys = {
                    (tuple(f['constrained_columns']), f['referred_table'], tuple(f['referred_columns']))
                    for f in inspector.get_foreign_keys(table_name.lower(), schema='public')
                    if f.get('referred_schema') in (None, 'public')
                }
                expected_fks = {((name,), f['ref'][0].lower(), (f['ref'][1],))
                                for name, f in fields.items() if f['ref']}
                if not expected_fks <= foreign_keys:
                    raise ValueError(f"Database foreign keys are outdated: {table_name}")
            for table_name, index_name, column, partial in (
                ('addresses', 'uq_addresses_one_default_per_user', 'user_id', True),
                ('cartitems', 'uq_cartitems_line_revision', 'line_revision', False),
            ):
                indexes = inspector.get_indexes(table_name, schema='public')
                index = next((i for i in indexes if i['name'] == index_name), None)
                if not index or not index['unique'] or index['column_names'] != [column]:
                    raise ValueError(f"Missing supplementary unique index: {index_name}")
                predicate = str(index.get('dialect_options', {}).get('postgresql_where') or '')
                normalized = predicate.lower().replace(' ', '').replace('(', '').replace(')', '')
                if (partial and normalized not in ('is_default=true', 'is_default')) or (not partial and predicate):
                    raise ValueError(f"Supplementary index predicate differs: {index_name}")
            for table_name, records in DATA.items():
                # Unquoted PostgreSQL names from 001_schema.sql are lowercase.
                table = Table(table_name.lower(), metadata, schema="public", autoload_with=session.connection())
                payload = [{key: typed_value(table.c[key], value) for key, value in record.items()} for record in records]
                result = session.execute(insert(table).values(payload))
                inserted[table_name] = result.rowcount
        for table_name, count in inserted.items():
            print(f"{table_name}: {count} inserted")
    finally:
        engine.dispose()


if __name__ == "__main__":
    main()
