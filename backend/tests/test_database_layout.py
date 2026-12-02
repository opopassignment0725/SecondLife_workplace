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

class RuntimeRepositorySchemaTests(unittest.TestCase):
    def repository(self, legacy=False, wrong_region=False):
        from app.repository import Repository
        from sqlalchemy import Table, Column, String
        repository = Repository()
        contract, _ = preflight.validate_schema()
        for name, fields in contract.items():
            columns=[]
            for field in fields:
                if field == 'region' and legacy:
                    continue
                columns.append(Column('unexpected' if field == 'region' and wrong_region else field, String))
            Table(name.lower(), repository.metadata, *columns)
        return repository

    def test_runtime_accepts_129_field_region_schema(self):
        tables=self.repository().tables(None)
        self.assertEqual(sum(len(table.c) for table in tables.values()),129)
        self.assertIn('region',tables['users'].c)

    def test_runtime_rejects_legacy_schema_with_actionable_message(self):
        from fastapi import HTTPException
        with self.assertRaises(HTTPException) as raised:
            self.repository(legacy=True).tables(None)
        self.assertEqual(raised.exception.status_code,503)
        self.assertIn('005_product_image_url.sql',raised.exception.detail)

    def test_count_alone_cannot_replace_region(self):
        from fastapi import HTTPException
        with self.assertRaises(HTTPException):
            self.repository(wrong_region=True).tables(None)

    def test_old_schema_without_image_requires_migration(self):
        from fastapi import HTTPException
        repository=self.repository()
        table=repository.metadata.tables['public.products']
        table._columns.remove(table.c.image_url)
        with self.assertRaises(HTTPException) as raised:
            repository.tables(None)
        self.assertIn('005_product_image_url.sql',raised.exception.detail)

if __name__ == '__main__':
    unittest.main()
