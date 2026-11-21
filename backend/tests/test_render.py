import importlib.util
import os
from pathlib import Path
import unittest
from unittest.mock import patch

from sqlalchemy import make_url

PATH = Path(__file__).resolve().parents[1] / 'render/cloud_brain.py'
spec = importlib.util.spec_from_file_location('render_entry', PATH)
entry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(entry)


class RenderTests(unittest.TestCase):
    def test_missing_cloud_database_fails_without_local_env_fallback(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(ValueError):
                entry.create_render_app()

    def test_cloud_database_and_cors_are_used_without_connecting(self):
        env = {
            'DATABASE_URL': 'postgresql+psycopg://demo:example@pooler.example.test:5432/postgres',
            'CORS_ALLOWED_ORIGINS': '["https://frontend.example.test"]',
            'AUTH_SECRET': 'test-only-stable-secret-not-for-deployment',
            'ENABLE_BACKGROUND_JOBS': 'true',
            'ENABLE_SIMULATED_PAYMENTS': 'true',
        }
        with patch.dict(os.environ, env, clear=True):
            app = entry.create_render_app()
            self.assertEqual(app.state.engine.url, make_url(env['DATABASE_URL']))
            self.assertEqual(app.user_middleware[0].kwargs['allow_origins'], ['https://frontend.example.test'])
            self.assertTrue(app.state.settings.enable_background_jobs)
            self.assertTrue(app.state.settings.enable_simulated_payments)
            app.state.engine.dispose()

    def test_cloud_requires_stable_secret(self):
        for secret in ('', 'short'):
            with patch.dict(os.environ, {
                'DATABASE_URL': 'postgresql+psycopg://demo:example@pooler.example.test:5432/postgres',
                'AUTH_SECRET': secret,
            }, clear=True):
                with self.assertRaisesRegex(ValueError, 'AUTH_SECRET'):
                    entry.create_render_app()

    def test_render_listener_uses_port_and_one_worker(self):
        with patch.dict(os.environ, {'PORT': '12345'}, clear=True), \
                patch.object(entry, 'create_render_app', return_value='app'), \
                patch('uvicorn.run') as run:
            entry.main()
            run.assert_called_once_with('app', host='0.0.0.0', port=12345, workers=1, reload=False)

    def test_invalid_port_stops_startup(self):
        for value in ('abc', '0', '65536'):
            with self.subTest(value=value), patch.dict(os.environ, {'PORT': value}, clear=True):
                with self.assertRaises(SystemExit):
                    entry.main()


if __name__ == '__main__':
    unittest.main()
