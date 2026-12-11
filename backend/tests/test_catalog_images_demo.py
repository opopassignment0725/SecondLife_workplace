"""Offline tests for the optional actual photo and idempotent demo seed."""
from unittest import TestCase
from app.config import Settings
from app.services import command
from app.catalog import CATALOG
from test_final_stabilization import OfflineUnit, SELLER
from seed_apple_demo import plan, seed
from fastapi import HTTPException

class CatalogueImageDemoTests(TestCase):
    def test_apple_listing_without_photo(self):
        u=OfflineUnit();m=CATALOG['models'][0]; settings=Settings(_env_file=None,database_url='')
        data=dict(catalog=dict(model=m['id'],storage=(m['storage'] or [''])[0],color=(m['colors'] or [''])[0]),price=2500,stock=2,minOfferPct=80,condition='Excellent',desc='Demo test',battery=95,enabled=True,imageUrl='')
        command(u,SELLER,'listing.save',data,settings);created=u.rows('products')[-1];self.assertIsNone(created['image_url']);self.assertEqual(created['on_hand_qty'],2)
        with self.assertRaises(HTTPException):command(u,SELLER,'listing.save',dict(data,imageUrl='https://example.com/forged.png',uploadToken='bad'),settings)
    def test_seed_is_idempotent_and_preserves_old_listing(self):
        # SL_CATALOG_TEST_SYNC: the seed policy is six rows for the first 20 models,
        # five for the remainder. Keep independent count and coverage checks.
        u = OfflineUnit()
        before = u.one('products', 'product')
        rows = plan()
        models = CATALOG['models']
        expected = 6 * min(20, len(models)) + 5 * max(0, len(models) - 20)
        self.assertEqual(len(rows), expected)
        self.assertEqual({r['spec']['model'] for r in rows}, {m['id'] for m in models})
        self.assertEqual(len({(r['seller'], r['spec']['model'], r['spec']['storage'], r['spec']['color']) for r in rows}), expected)
        for i, m in enumerate(models):
            group = [r for r in rows if r['spec']['model'] == m['id']]
            self.assertEqual(len(group), 6 if i < 20 else 5)
            for r in group:
                self.assertIn(r['spec']['storage'], m['storage'] or [''])
                self.assertIn(r['spec']['color'], m['colors'] or [''])
                self.assertTrue(not m.get('allowed') or r['spec']['color'] in m['allowed'].get(r['spec']['storage'], []))
        creds = []
        self.assertEqual(seed(u, rows, creds), (10, expected, 0))
        self.assertEqual(len(creds), 10)
        self.assertEqual(len(u.rows('products')), expected + 1)
        first_seed = u.snapshot_rows()
        repeat_creds = []
        self.assertEqual(seed(u, rows, repeat_creds), (0, 0, expected))
        self.assertEqual(repeat_creds, [])
        self.assertEqual(u.snapshot_rows(), first_seed)
        self.assertEqual(u.one('products', 'product'), before)
    def test_exact_model_has_three_distinct_sellers(self):
        for m in CATALOG['models']:
            group=[r for r in plan() if r['spec']['model']==m['id']];first=group[0]['spec'];self.assertGreaterEqual(len({r['seller'] for r in group if r['spec']==first}),3)
