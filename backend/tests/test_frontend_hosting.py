import tempfile
import unittest
from pathlib import Path
from fastapi import FastAPI, HTTPException
from starlette.routing import Match
from app.frontend import install_frontend


class FrontendHostingTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        (self.root / 'assets').mkdir()
        (self.root / 'assets/app.js').write_text('export {};')
        (self.root / 'index.html').write_text('<div id="root"></div>')
        self.app = FastAPI()
        @self.app.get('/api/state')
        def state(): return {'api': True}
        install_frontend(self.app, self.root)

    def tearDown(self):
        self.temp.cleanup()

    def resolve(self, path):
        scope = {'type':'http', 'method':'GET', 'path':path, 'root_path':''}
        for route in self.app.routes:
            match, child = route.matches(scope)
            if match == Match.FULL:
                return route, child
        self.fail('No route matched')

    def test_nested_pages_return_index_without_caching(self):
        for path in ('/', '/login', '/buyer/cases', '/seller/orders', '/admin/settings'):
            route, child = self.resolve(path)
            response = route.endpoint(**child.get('path_params', {}))
            self.assertEqual(response.path, self.root.resolve() / 'index.html')
            self.assertEqual(response.headers['cache-control'], 'no-store')

    def test_api_route_precedes_spa(self):
        route, child = self.resolve('/api/state')
        self.assertEqual(route.endpoint(), {'api': True})

    def test_unknown_api_and_private_paths_are_not_html(self):
        for path in ('/api/missing', '/.env', '/backend/local/.env', '/missing.js'):
            route, child = self.resolve(path)
            with self.assertRaises(HTTPException) as caught:
                route.endpoint(**child['path_params'])
            self.assertEqual(caught.exception.status_code, 404)

    def test_assets_are_confined_to_public_directory(self):
        route, _ = self.resolve('/assets/app.js')
        self.assertIsNotNone(route.app.lookup_path('app.js')[1])
        self.assertIsNone(route.app.lookup_path('../index.html')[1])
        self.assertIsNone(route.app.lookup_path('missing.js')[1])

    def test_missing_build_fails_startup(self):
        (self.root / 'index.html').unlink()
        with self.assertRaisesRegex(RuntimeError, 'Frontend build missing'):
            install_frontend(FastAPI(), self.root)
