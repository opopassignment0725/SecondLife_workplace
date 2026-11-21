import unittest
from unittest.mock import Mock

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.config import Settings
from app.main import create_app


class FoundationTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(Settings(_env_file=None, database_url=""))
        self.client = TestClient(self.app)

    def test_health_works_without_database(self):
        self.assertEqual(self.client.get("/health").status_code, 200)

    def test_readiness_reports_missing_configuration(self):
        response = self.client.get("/ready")
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()["detail"]["code"], "DATABASE_NOT_CONFIGURED")

    def test_allowed_lan_preflight(self):
        response = self.client.options("/health", headers={
            "Origin": "http://192.168.0.6:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Authorization",
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["access-control-allow-origin"], "http://192.168.0.6:5173")

    def test_unlisted_origin_is_not_allowed(self):
        response = self.client.options("/health", headers={
            "Origin": "https://unlisted.example", "Access-Control-Request-Method": "GET"
        })
        self.assertEqual(response.status_code, 400)
        self.assertNotIn("access-control-allow-origin", response.headers)

    def test_database_error_does_not_expose_credentials(self):
        engine = Mock()
        engine.connect.side_effect = OperationalError("secret-password", {}, Exception("secret-host"))
        self.app.state.engine = engine
        response = self.client.get("/ready")
        self.assertEqual(response.status_code, 503)
        self.assertNotIn("secret", response.text)

    def test_production_requires_database(self):
        with self.assertRaises(ValueError):
            Settings(_env_file=None, app_env="production", database_url="")

    def test_origins_reject_paths(self):
        with self.assertRaises(ValueError):
            Settings(_env_file=None, database_url="", cors_allowed_origins=["http://localhost:5173/buyer"])


if __name__ == "__main__":
    unittest.main()
