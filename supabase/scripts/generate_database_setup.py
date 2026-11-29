"""Bundle the approved disposable-test-data rebuild; does not connect to a database."""
import argparse
import re
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'supabase'))
from generate_sql import artifacts
from schema_contract import validate_schema


def generate():
    contract, _ = validate_schema()
    generated = artifacts()  # validates the complete fixture before producing any output
    tables = ', '.join('public.' + name.lower() for name in contract)
    prefixes = 'uid add cat mod prod wish cart cti ofr ord oit pay dlv evt rev cas ntf clr'.split()
    sequences = ', '.join('public.sl_' + prefix + '_seq' for prefix in prefixes)
    parts = [
        '-- DESTRUCTIVE: authorised disposable SecondLife test data only.',
        '-- STEP 1 ONLY: replaces 19 project tables; removes old API sequences. No seed or API setup.',
        '-- Stop the backend and background jobs before execution; restart with the new code afterwards.',
        '-- Supabase Auth/Storage and unrelated tables are not targeted. External dependencies cause failure.',
        '-- No CASCADE and no DROP SCHEMA. All changes are in one transaction.',
        'BEGIN;', "SET LOCAL lock_timeout = '15s';", "SET LOCAL statement_timeout = '120s';",
        'SELECT pg_advisory_xact_lock(219419);',
        'DO $secondlife_setup$',
        'DECLARE setup_stage text; error_context text;',
        'BEGIN',
        "setup_stage := 'drop project tables';",
        f'DROP TABLE IF EXISTS {tables} RESTRICT;',
        "setup_stage := 'drop API sequences';",
        f'DROP SEQUENCE IF EXISTS {sequences} RESTRICT;',
    ]
    for name in ('001_create_all.sql',):
        content = generated[name] if name in generated else (ROOT / 'supabase' / name).read_text(encoding='utf-8')
        content = '\n'.join(line for line in content.splitlines() if line.strip() not in ('BEGIN;', 'COMMIT;'))
        # PostgreSQL already folds these unquoted names to lowercase. Make the
        # physical schema explicit without changing any entity or constraint.
        table_pattern = '|'.join(re.escape(table) for table in contract)
        content = re.sub(
            rf'\b(CREATE TABLE|REFERENCES|ON)\s+({table_pattern})\b',
            lambda match: match[1] + ' public.' + match[2].lower(), content)
        content = re.sub(
            r'(?m)^(CREATE TABLE public\.\w+|CREATE UNIQUE INDEX IF NOT EXISTS \w+)',
            lambda match: "setup_stage := '" + match[0] + "';\n" + match[0], content)
        parts += [f'-- Bundled source: {name}', content]
    parts += [
        'EXCEPTION WHEN OTHERS THEN',
        'GET STACKED DIAGNOSTICS error_context = PG_EXCEPTION_CONTEXT;',
        "RAISE EXCEPTION USING ERRCODE = SQLSTATE, MESSAGE = format('SecondLife setup failed at [%s]: %s', setup_stage, SQLERRM), DETAIL = error_context;",
        'END;',
        '$secondlife_setup$;',
    ]
    names = ','.join("'" + name.lower() + "'" for name in contract)
    parts += [f"DO $$ BEGIN IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name IN ({names})) <> 128 THEN RAISE EXCEPTION 'Expected exactly 128 project fields'; END IF; END $$;",
              'COMMIT;',
              f"SELECT count(DISTINCT table_name) AS project_tables, count(*) AS project_fields FROM information_schema.columns WHERE table_schema='public' AND table_name IN ({names});",
              '-- Continue with step 2: latest_Validate_All_Create_Tables.sql', '']
    return '\n'.join(parts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    content = generate()
    target = ROOT / 'supabase/latest_Database_Setup.sql'
    if args.check:
        if target.read_text(encoding='utf-8') != content:
            raise ValueError('Rebuild bundle is stale; regenerate it.')
    else:
        target.write_text(content, encoding='utf-8')
    print('PASS: step 1 schema-only setup matches the approved design; no database changes executed.')


if __name__ == '__main__':
    main()
