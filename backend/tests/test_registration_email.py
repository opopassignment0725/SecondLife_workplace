"""Registration preflight: isolated from the real database."""
import unittest
from contextlib import contextmanager
from unittest.mock import patch
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from app import api

class RegistrationEmailTests(unittest.TestCase):
    def setUp(self):
        self.existing={'used@example.test'};self.calls=[]
        @contextmanager
        def transaction(app):
            yield self
        self.patch=patch.object(api,'transaction',transaction);self.patch.start();self.addCleanup(self.patch.stop)
        app=FastAPI();app.include_router(api.router);self.client=TestClient(app)
        self.addCleanup(self.client.close)
    def rows(self,table,**filters):
        self.calls.append((table,filters))
        return [{'email':filters['email']}] if filters['email'] in self.existing else []
    def check(self,email):
        return self.client.post('/api/auth/check-email',json={'email':email})
    def test_new_email_available_without_creating_account(self):
        self.assertEqual(self.check('new@example.test').json(),{'available':True})
        self.assertEqual(self.calls,[('users',{'email':'new@example.test'})])
    def test_duplicate_normalized_email_blocked(self):
        response=self.check(' USED@EXAMPLE.TEST ');self.assertEqual(response.status_code,409);self.assertIn('Email already registered',response.json()['detail'])
    def test_invalid_email_does_not_query(self):
        self.assertEqual(self.check('invalid').status_code,400);self.assertEqual(self.calls,[])
    def test_final_registration_still_rejects_email_taken_after_preflight(self):
        self.assertEqual(self.check('new@example.test').status_code,200);self.existing.add('new@example.test')
        response=self.client.post('/api/auth/register',json={'email':'new@example.test','name':'Test Name','password':'Test1234!'});self.assertEqual(response.status_code,409)
    def test_database_failure_does_not_report_available(self):
        @contextmanager
        def unavailable(app):
            raise HTTPException(503,'Database unavailable');yield
        with patch.object(api,'transaction',unavailable):self.assertEqual(self.check('new@example.test').status_code,503)

if __name__=='__main__':unittest.main()
