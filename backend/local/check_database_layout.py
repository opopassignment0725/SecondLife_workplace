"""Read-only 128-field layout verification. Prints aggregate counts, never credentials or row data."""
import sys
from pathlib import Path
from sqlalchemy import text
from local_brain import settings
from app.database import build_engine

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'supabase/scripts'))
from schema_contract import validate_schema


def inspect(connection):
    contract, _ = validate_schema()
    connection.execute(text('SET TRANSACTION READ ONLY'))
    connection.execute(text("SET LOCAL statement_timeout = '15s'"))
    rows = connection.execute(text("SELECT table_name,column_name FROM information_schema.columns WHERE table_schema='public'")).all()
    actual = {}
    for table, column in rows:
        actual.setdefault(table, set()).add(column)
    expected = {t.lower(): set(fields) for t, fields in contract.items()}
    print('Project tables:', sum(t in actual for t in expected))
    print('Project fields:', sum(len(actual.get(t, ())) for t in expected))
    if all(actual.get(t) == fields for t, fields in expected.items()):
        print('PASS: exact 19-table, 128-field layout; do not run setup again.')
        return 0
    print('BLOCKED: database differs from the approved 128-field layout.')
    print('Use latest_Database_Setup.sql only when intentionally replacing disposable test data.')
    return 1


def main():
    engine = None
    try:
        engine = build_engine(settings())
        if engine is None:
            print('BLOCKED: DATABASE_URL is not configured.')
            return 2
        with engine.connect() as connection:
            with connection.begin():
                return inspect(connection)
    except Exception as error:
        # Never emit raw connection exceptions (they may include host/account details).
        message = str(getattr(error, 'orig', error)).lower()
        category = next((label for label, patterns in {
            'DNS resolution failed': ('getaddrinfo', 'could not translate host', 'name or service not known'),
            'database authentication failed': ('password authentication failed', 'tenant or user not found'),
            'connection timed out or refused': ('timeout expired', 'connection refused', 'network is unreachable', 'connection timeout'),
            'TLS verification failed': ('certificate verify failed',),
            'connection blocked by operating system': ('permission denied', '10013', 'access permissions'),
        }.items() if any(pattern in message for pattern in patterns)), 'connection or read-only query failed')
        print('BLOCKED:', type(error).__name__, '-', category, '; no database changes applied.')
        return 2
    finally:
        if engine is not None:
            engine.dispose()


if __name__ == '__main__':
    raise SystemExit(main())
