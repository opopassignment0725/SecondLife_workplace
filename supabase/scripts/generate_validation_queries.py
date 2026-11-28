"""Generate steps 2-5 for the SQL Editor workflow, entirely offline."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'supabase'))
from generate_sql import artifacts, literal
from schema_contract import validate_schema
from malaysia_data import DATA


def main():
    contract, schema = validate_schema()
    generated = artifacts()
    names = ','.join("'"+t.lower()+"'" for t in contract)
    columns = []
    for t, fields in contract.items():
        for n, f in fields.items():
            dtype = f['type'].replace('varchar','character varying').replace('decimal','numeric').replace('timestamp','timestamp without time zone')
            nullable = 'false' if 'not null' in schema[t]['fields'][n]['attrs'] else 'true'
            columns.append(f"('{t.lower()}','{n}','{dtype}',{nullable})")
    prefix = "-- STEP 2: read-only exact column/type/nullability and constraint-count checks.\nWITH expected(table_name,column_name,data_type,nullable) AS (VALUES\n"+',\n'.join(columns)+"\n), actual AS (SELECT c.relname::text table_name,a.attname::text column_name,format_type(a.atttypid,a.atttypmod) data_type,NOT a.attnotnull nullable FROM pg_attribute a JOIN pg_class c ON c.oid=a.attrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname IN ("+names+") AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped), differences AS (SELECT * FROM ((SELECT * FROM expected EXCEPT SELECT * FROM actual) UNION ALL (SELECT * FROM actual EXCEPT SELECT * FROM expected)) d), checks AS (\n"
    checks = ["SELECT 'Exact columns, types and nullability'::text AS check_name, (SELECT count(*) FROM differences)::bigint AS failures"]
    for t in contract:
        for typ, number in [('p',1),('f',sum(bool(f['ref']) for f in contract[t].values())),('u',len(schema[t]['unique'])),('c',len(schema[t]['checks']))]:
            checks.append(f"SELECT '{t}: {typ} constraints',abs((SELECT count(*) FROM pg_constraint WHERE conrelid=to_regclass('public.{t.lower()}') AND contype='{typ}')-{number})")
    text=prefix+'\nUNION ALL\n'.join(checks)+"\n) SELECT check_name,CASE WHEN failures=0 THEN 'PASS' ELSE 'FAIL' END AS result,failures FROM checks ORDER BY check_name;\n"
    (ROOT/'supabase/latest_Validate_All_Create_Tables.sql').write_text(text,encoding='utf-8')
    # Compare each complete typed fixture row in both directions, catching wrong values,
    # missing rows and unexpected extras, not just correct counts.
    checks=[]
    for t, fields in contract.items():
        cols=', '.join(fields)
        rows=[]
        for row in DATA[t]:
            rows.append('('+', '.join(literal(row[n],f['kind'])+'::'+f['type'] for n,f in fields.items())+')')
        expected='VALUES '+',\n'.join(rows)
        diff=f'((SELECT {cols} FROM public.{t} EXCEPT ALL {expected}) UNION ALL ({expected} EXCEPT ALL SELECT {cols} FROM public.{t}))'
        checks.append(f"SELECT '{t}'::text AS table_name,{len(rows)}::bigint AS expected_rows,(SELECT count(*) FROM public.{t}) AS actual_rows,(SELECT count(*) FROM {diff} d) AS different_rows")
    text='-- STEP 4: read-only exact fixture verification. Run before changing passwords or starting background jobs.\nWITH checks AS (\n'+'\nUNION ALL\n'.join(checks)+"\n) SELECT *,CASE WHEN different_rows=0 THEN 'PASS' ELSE 'FAIL' END AS result FROM checks ORDER BY table_name;\n"
    (ROOT/'supabase/latest_Validate_All_Mock_Data.sql').write_text(text,encoding='utf-8')
    (ROOT/'supabase/latest_Insert_All_Mock_Data.sql').write_text('-- STEP 3: insert once after empty-table creation.\n'+generated['002_insert_all_mock_data.sql'],encoding='utf-8')
    access=(ROOT/'supabase/003_api_sequences_and_access.sql').read_text(encoding='utf-8')
    prefixes='uid add cat mod prod wish cart cti ofr ord oit pay dlv evt rev cas ntf clr'.split()
    access+='\n-- Verification: every row should return PASS.\n'
    access+='\nUNION ALL\n'.join(f"SELECT 'sl_{p}_seq'::text AS check_name,CASE WHEN to_regclass('public.sl_{p}_seq') IS NOT NULL THEN 'PASS' ELSE 'FAIL' END AS result" for p in prefixes)+';\n'
    access+=f"SELECT r AS role_name,t AS table_name,CASE WHEN NOT(has_table_privilege(r,'public.'||t,'SELECT') OR has_table_privilege(r,'public.'||t,'INSERT') OR has_table_privilege(r,'public.'||t,'UPDATE') OR has_table_privilege(r,'public.'||t,'DELETE')) THEN 'PASS' ELSE 'FAIL' END AS result FROM unnest(ARRAY['anon','authenticated']) r CROSS JOIN unnest(ARRAY[{names}]) t ORDER BY r,t;\n"
    (ROOT/'supabase/latest_API_Sequences_And_Access.sql').write_text('-- STEP 5: initialize API identifiers and restrict browser table access.\n'+access,encoding='utf-8')
    print('Generated steps 2-5: 127 column expectations, 19 exact fixture comparisons, 18 sequence checks and 38 table-access checks.')


if __name__=='__main__':main()
