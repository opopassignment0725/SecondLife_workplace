"""Backend-only checks: never read diagram/reference/mockup resources."""
import copy
import importlib.util
import io
import sys
import unittest
from contextlib import redirect_stdout, redirect_stderr
from pathlib import Path
from unittest.mock import patch

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND.parent / 'supabase/scripts'))
from malaysia_data import DATA
from schema_contract import validate_data, validate_schema, physical
from business_validation import validate_business_data
from generate_schema import generate, main as generate_main


def runner():
    spec = importlib.util.spec_from_file_location('seed_runner_commands', BACKEND.parent/'supabase/scripts/002_seed_malaysia.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class BackendWorkflowTests(unittest.TestCase):
    def test_default_seed_is_offline(self):
        module = runner()
        with patch.object(module, 'build_engine') as engine, redirect_stdout(io.StringIO()):
            module.main([])
            module.main(['--validate-only'])
            engine.assert_not_called()

    def test_unknown_or_conflicting_args_stop_before_connection(self):
        module = runner()
        for args in (['--validte-only'], ['--apply','--validate-only']):
            with self.subTest(args=args), patch.object(module, 'build_engine') as engine, redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit) as error: module.main(args)
                self.assertEqual(error.exception.code, 2)
                engine.assert_not_called()

    def test_sql_check_is_read_only(self):
        with patch.object(Path, 'write_text', side_effect=AssertionError('Unexpected write')), redirect_stdout(io.StringIO()):
            generate_main(['--check'])
        ddl, _ = generate()
        self.assertEqual(ddl, (BACKEND.parent/'supabase/scripts/001_schema.sql').read_text(encoding='utf-8'))
        self.assertEqual(ddl.count('CREATE TABLE '), 19)
        self.assertEqual(ddl.count('ON DELETE RESTRICT'), 30)

    def test_schema_drift_stops_generation(self):
        schema = physical()
        schema['Cart']['unique'] = []
        with patch('schema_contract.physical', return_value=schema):
            with self.assertRaisesRegex(ValueError, 'uniqueness'): validate_schema()

    def test_supplementary_uniqueness(self):
        data = copy.deepcopy(DATA)
        data['Addresses'][1]['user_id'] = data['Addresses'][0]['user_id']
        with self.assertRaisesRegex(ValueError, 'Supplementary'): validate_data(data)
        data = copy.deepcopy(DATA)
        data['CartItems'][1]['line_revision'] = data['CartItems'][0]['line_revision']
        with self.assertRaisesRegex(ValueError, 'Supplementary'): validate_data(data)

    def test_all_declared_simple_domains(self):
        data = copy.deepcopy(DATA)
        data['Users'][0]['role'] = 'OWNER'
        with self.assertRaisesRegex(ValueError, 'domain'): validate_data(data)

    def test_cross_record_business_failures(self):
        for table, field, value in [('Orders','address_id','ADD1002'), ('Products','reserved_qty','999'),
                                    ('Payments','amount','1.00'), ('Reviews','reviewer_id','UID1005'),
                                    ('ReportsDisputes','product_id','PROD1001')]:
            with self.subTest(table=table, field=field):
                data = copy.deepcopy(DATA)
                data[table][0][field] = value
                with self.assertRaises(ValueError): validate_business_data(data)

    def test_fixture_business_validation(self):
        validate_data(DATA)
        validate_business_data(DATA)


if __name__ == '__main__': unittest.main()
