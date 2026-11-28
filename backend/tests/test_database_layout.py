"""Preflight must be read-only and reject unknown layouts before business queries."""
import contextlib
import importlib.util
import io
from pathlib import Path
import sys
import unittest

LOCAL = Path(__file__).resolve().parents[1] / 'local'
sys.path.insert(0, str(LOCAL))
spec = importlib.util.spec_from_file_location('migration_preflight', LOCAL / 'check_database_layout.py')
preflight = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preflight)


class Connection:
    def __init__(self, columns):
        self.columns = columns
        self.queries = []

    def execute(self, query):
        self.queries.append(str(query))
        if len(self.queries) > 3:
            raise AssertionError('Unexpected business query for an already-current or unknown schema')
        return self

    def all(self):
        return self.columns


class PreflightTests(unittest.TestCase):
    def test_current_layout_does_not_attempt_migration(self):
        contract, _ = preflight.validate_schema()
        connection = Connection([(table.lower(), field) for table, fields in contract.items() for field in fields])
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertEqual(preflight.inspect(connection), 0)
        self.assertEqual(connection.queries[0], 'SET TRANSACTION READ ONLY')
        self.assertIn('do not run', output.getvalue())

    def test_unknown_layout_stops_before_business_queries(self):
        connection = Connection([('users', 'unexpected_column')])
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(preflight.inspect(connection), 1)
        self.assertEqual(len(connection.queries), 3)


if __name__ == '__main__':
    unittest.main()
