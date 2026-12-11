"""Offline regressions for catalogue variants, direct purchase and delivery."""
from datetime import timedelta
from unittest import TestCase
from unittest.mock import patch
from fastapi import HTTPException
from app.catalog import CATALOG, variant, find_or_create_model, parse_variant, listing_note, parse_note
from app.services import command, advance_tracking
from test_final_stabilization import OfflineUnit, NOW, SETTINGS, BUYER, SELLER

class ElectronicsTests(TestCase):
    def setUp(self):
        from decimal import Decimal
        self.u=OfflineUnit(); self.u.put('products','product',on_hand_qty=30,price=Decimal('79')); self.u.put('cartitems','line',quantity=17)
        clock=patch('app.services.utcnow',return_value=NOW); clock.start(); self.addCleanup(clock.stop)
    def cmd(self,a,n,d): return command(self.u,a,n,d,SETTINGS)
    def request(self): return dict(id='product',qty=5,price='79.00',address='ship',key='a'*32)
    def test_direct_purchase_preserves_cart_and_replays(self):
        req=self.request(); oid=self.cmd(BUYER,'checkout.direct',req)['orders'][0]
        self.assertEqual(self.cmd(BUYER,'checkout.direct',req)['orders'],[oid])
        self.cmd(BUYER,'payment',dict(id=oid,success=True));self.cmd(BUYER,'payment',dict(id=oid,success=True))
        self.assertEqual(self.u.one('cartitems','line')['quantity'],17)
        self.assertEqual(self.u.one('products','product')['on_hand_qty'],25)
        self.assertEqual(self.cmd(BUYER,'checkout.direct',req)['orders'],[oid])
    def test_direct_without_cart(self):
        self.u.delete('cartitems','line');oid=self.cmd(BUYER,'checkout.direct',self.request())['orders'][0]
        self.cmd(BUYER,'payment',dict(id=oid,success=True));self.assertEqual(self.u.rows('cartitems'),[])
    def test_variant_data_fits_schema(self):
        self.assertEqual(len(CATALOG['categories']),8)
        # SL_CATALOG_TEST_SYNC: validate both allowed and forbidden combinations.
        for m in CATALOG['models']:
            valid_count = 0
            for storage in m['storage'] or ['']:
                for color in m['colors'] or ['']:
                    with self.subTest(model=m['id'], storage=storage, color=color):
                        allowed = not m.get('allowed') or color in m['allowed'].get(storage, [])
                        if allowed:
                            model, key, title = variant(m['id'], storage, color)
                            self.assertEqual(model['id'], m['id'])
                            self.assertLessEqual(len(key), 120)
                            self.assertLessEqual(len(title), 120)
                            valid_count += 1
                        else:
                            with self.assertRaises(HTTPException) as exc:
                                variant(m['id'], storage, color)
                            self.assertEqual(exc.exception.status_code, 400)
            self.assertGreater(valid_count, 0, m['id'])
        with self.assertRaises(HTTPException):variant(CATALOG['models'][0]['id'],'999TB','unknown')
    def test_variant_reused_and_battery_roundtrip(self):
        m=CATALOG['models'][0]; spec=dict(model=m['id'],storage=(m['storage'] or [''])[0],color=(m['colors'] or [''])[0])
        a=find_or_create_model(self.u,spec);b=find_or_create_model(self.u,spec)
        self.assertEqual(a['model_id'],b['model_id']);self.assertEqual(parse_variant(a)['model'],m['id'])
        self.assertEqual(parse_note(listing_note('Good device',95)),('Good device',95))
    def test_request_driven_delivery_and_courier(self):
        oid=self.cmd(BUYER,'checkout.direct',self.request())['orders'][0];self.cmd(BUYER,'payment',dict(id=oid,success=True))
        with self.assertRaises(HTTPException):self.cmd(SELLER,'delivery.ship',dict(id=oid,courier='Unknown courier'))
        with patch('app.services.deadlines',return_value=(NOW+timedelta(seconds=4),NOW+timedelta(seconds=14))):self.cmd(SELLER,'delivery.ship',dict(id=oid,courier='Pos Laju'))
        advance_tracking(self.u,BUYER,now=NOW+timedelta(seconds=15));advance_tracking(self.u,BUYER,now=NOW+timedelta(seconds=20))
        d=self.u.rows('deliveries',order_id=oid)[0];self.assertEqual(d['delivery_status'],'DELIVERED');self.assertTrue(d['tracking_number'].startswith('SL-DEMO-'))
        self.assertEqual(len(self.u.rows('trackingevents',delivery_id=d['delivery_id'],event_type='DELIVERED')),1)
