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
        u=OfflineUnit(); before=u.one('products','product');rows=plan();self.assertEqual(len(rows),300);self.assertEqual(len({r['spec']['model'] for r in rows}),len(CATALOG['models']))
        creds=[];self.assertEqual(seed(u,rows,creds),(10,300,0));self.assertEqual(len(creds),10);self.assertEqual(seed(u,rows,[]),(0,0,300));self.assertEqual(u.one('products','product'),before)
    def test_exact_model_has_three_distinct_sellers(self):
        for m in CATALOG['models']:
            group=[r for r in plan() if r['spec']['model']==m['id']];first=group[0]['spec'];self.assertGreaterEqual(len({r['seller'] for r in group if r['spec']==first}),3)
