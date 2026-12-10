"""Offline regression tests for the deadline, refund, review and settings rules.
No database URL, live account, network or fixture files are needed.
"""
import copy
from datetime import datetime, timedelta
from decimal import Decimal
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch
from fastapi import HTTPException
from app.repository import Unit, PK, TABLES, require
from app.services import command, maintenance
from app.views import state, notification_text
from app.addresses import address_command

NOW = datetime(2026, 12, 10, 12)
SETTINGS = SimpleNamespace(enable_simulated_payments=True)
BUYER = {'user_id': 'buyer', 'role': 'BUYER'}
SELLER = {'user_id': 'seller', 'role': 'SELLER'}
ADMIN = {'user_id': 'admin', 'role': 'ADMIN'}


class OfflineUnit(Unit):
    """Small business-rule test double; not a PostgreSQL integration test."""
    def __init__(self):
        self.data = {t: [] for t in TABLES}
        self.t = {'addresses': SimpleNamespace(c={'address_parts': None})}
        self.counter = 0
        self.data['users'] = [dict(user_id=uid, role=role, name=uid, email=uid+'@example.test',
                                  account_status='ACTIVE', created_at=NOW) for uid, role in
                             [('buyer','BUYER'),('seller','SELLER'),('other','BUYER'),('admin','ADMIN')]]
        self.data['categories'] = [dict(category_id='cat', category_name='Books')]
        self.data['productmodels'] = [dict(model_id='model', category_id='cat', model_name='Original book', model_description='Book')]
        self.data['products'] = [dict(product_id='product', model_id='model', seller_id='seller', condition='Good',
                                      price=Decimal('80'), minimum_offer_price=Decimal('60'), on_hand_qty=5,
                                      reserved_qty=0, listing_enabled=True, appearance_note='')]
        self.data['addresses'] = [dict(address_id='ship', user_id='buyer', recipient_name='Buyer Name', phone='0123456789',
                                       full_address='Original destination', address_label='Home', address_parts={},
                                       is_default=True, is_default_dispatch=False),
                                  dict(address_id='dispatch', user_id='seller', recipient_name='Seller Name', phone='0191234567',
                                       full_address='Original sender address', address_label='Home', address_parts={},
                                       is_default=False, is_default_dispatch=True)]
        self.data['cart'] = [dict(cart_id='cart', user_id='buyer')]
        self.data['cartitems'] = [dict(cart_item_id='line', cart_id='cart', product_id='product', quantity=1,
                                      line_revision='CLR0001', item_status='ACTIVE')]
        self.data['platformsettings'] = [dict(setting_key=k, setting_value=str(v)) for k,v in
              [('payment_timeout_seconds',60), ('offer_expiration_seconds',3600), ('delivery_cooldown_seconds',30),
               ('trusted_seller_min_reviews',3),('trusted_seller_min_rating',4)]]
    def rows(self, table, **filters):
        return copy.deepcopy([r for r in self.data[table] if all(r.get(k)==v for k,v in filters.items())])
    def snapshot_rows(self):
        return copy.deepcopy(self.data)
    def one(self, table, identity, lock=False):
        rows=self.rows(table, **{PK[table]:identity}); require(bool(rows),'Not found',404); return rows[0]
    def put(self, table, identity, **values):
        next(r for r in self.data[table] if r[PK[table]]==identity).update(copy.deepcopy(values))
    def add(self, table, **values):
        self.counter+=1
        defaults={'orders':{'cancellation_reason':None},'deliveries':{'receipt_confirmed_at':None},
                  'reviews':{'removed_at':None},'reportsdisputes':{'order_id':None,'product_id':None,'reported_user_id':None,
                              'resolved_at':None,'resolved_by':None,'resolution_note':None}}.get(table,{})
        row=dict(defaults,**values); row.setdefault(PK[table],f'{table}-{self.counter}')
        self.data[table].append(copy.deepcopy(row)); return row
    def delete(self, table, identity):
        self.data[table]=[r for r in self.data[table] if r[PK[table]]!=identity]
    def identifier(self, table):
        self.counter+=1; return f'CLR{self.counter+100:04d}'


class FinalStabilizationTests(TestCase):
    def setUp(self):
        self.u=OfflineUnit()
        self.clock=patch('app.services.utcnow', return_value=NOW); self.clock.start(); self.addCleanup(self.clock.stop)
    def run_cmd(self, actor, name, data):
        return command(self.u,actor,name,data,SETTINGS)
    def checkout(self, offer=None):
        price='70' if offer else '80'
        result=self.run_cmd(BUYER,'checkout',{'address':'ship','lines':[{'id':'line','revision':'CLR0001','price':price,'offerId':offer}]})
        return result['orders'][0]
    def paid(self):
        oid=self.checkout(); self.run_cmd(BUYER,'payment',{'id':oid,'success':True}); return oid
    def offer(self):
        self.run_cmd(BUYER,'offer.create',{'id':'product','price':70});return self.u.rows('offers')[-1]['offer_id']
    def notices(self,key):
        return [r['recipient_id'] for r in self.u.rows('notifications',event_key=key)]
    def test_expiry_releases_stock_once_and_keeps_cart(self):
        oid=self.checkout(); self.assertEqual(self.u.one('products','product')['reserved_qty'],1)
        with patch('app.services.utcnow',return_value=NOW+timedelta(seconds=61)):
            maintenance(self.u);maintenance(self.u)
            with self.assertRaises(HTTPException):self.run_cmd(BUYER,'payment',{'id':oid,'success':True})
        self.assertEqual(self.u.one('orders',oid)['cancellation_reason'],'PAYMENT_TIMEOUT')
        self.assertEqual(self.u.one('products','product')['reserved_qty'],0)
        self.assertEqual(self.u.one('products','product')['on_hand_qty'],5)
        self.assertEqual(len(self.u.rows('cartitems')),1)
        self.assertCountEqual(self.notices('ORDER_CANCELLED:'+oid),['buyer','seller'])
    def test_offer_expiry_notifies_both_and_blocks_redemption(self):
        offer=self.offer();self.run_cmd(SELLER,'offer.decide',{'id':offer,'accept':True})
        with patch('app.services.utcnow',return_value=NOW+timedelta(hours=2)):
            maintenance(self.u);maintenance(self.u)
            with self.assertRaises(HTTPException):self.checkout(offer)
        self.assertEqual(self.u.one('offers',offer)['offer_status'],'EXPIRED')
        self.assertCountEqual(self.notices('OFFER_EXPIRED:'+offer),['buyer','seller'])
    def test_redeemed_offer_is_not_reclassified_as_expired(self):
        offer=self.offer();self.run_cmd(SELLER,'offer.decide',{'id':offer,'accept':True});self.checkout(offer)
        with patch('app.services.utcnow',return_value=NOW+timedelta(hours=2)):maintenance(self.u)
        self.assertEqual(self.u.one('offers',offer)['offer_status'],'ACCEPTED')
        self.assertEqual(len(self.u.rows('offerredemptions',offer_id=offer)),1)
    def test_repeated_payment_never_double_deducts(self):
        oid=self.paid();self.run_cmd(BUYER,'payment',{'id':oid,'success':True})
        self.assertEqual(self.u.one('products','product')['on_hand_qty'],4)
        self.assertEqual(self.u.one('products','product')['reserved_qty'],0)
        self.assertCountEqual(self.notices('ORDER_PAID:'+oid),['buyer','seller'])
    def test_cart_increase_validates_stock_server_side(self):
        with self.assertRaises(HTTPException):self.run_cmd(BUYER,'cart.quantity',{'id':'line','revision':'CLR0001','qty':6})
        self.assertEqual(self.u.one('cartitems','line')['quantity'],1)
        self.run_cmd(BUYER,'cart.quantity',{'id':'line','revision':'CLR0001','qty':2})
        line=self.u.one('cartitems','line');self.assertEqual(line['quantity'],2)
        self.u.put('products','product',listing_enabled=False)
        self.run_cmd(BUYER,'cart.quantity',{'id':'line','revision':line['line_revision'],'qty':1})
        self.assertEqual(self.u.one('cartitems','line')['quantity'],1)
    def test_order_keeps_shipping_dispatch_and_title_snapshots(self):
        oid=self.checkout();before=self.u.one('orders',oid)
        def new_addr(identity,city):
            return {'id':identity,'name':'New Contact','phone':'0123456789','label':'Edited','parts':{'house':'18','street':'New Road','city':city,'postcode':'43000','state':'Selangor'}}
        address_command(self.u,BUYER,'address.save',new_addr('ship','Kajang'))
        address_command(self.u,SELLER,'address.save',new_addr('dispatch','Bangi'))
        self.u.put('productmodels','model',model_name='Updated title')
        saved=self.u.one('orders',oid)
        for key in ['recipient_name_snapshot','phone_snapshot','shipping_address_snapshot','dispatch_address_snapshot']:
            self.assertEqual(saved[key],before[key])
        buyer=state(self.u,BUYER);self.assertEqual(buyer['orders'][0]['lines'][0]['title'],'Original book')
        self.assertEqual(buyer['products'][0]['title'],'Updated title');self.assertNotIn('dispatchAddress',buyer['orders'][0])
        self.assertEqual(state(self.u,SELLER)['orders'][0]['dispatchAddress']['fullAddress'],'Original sender address')
    def test_delivered_and_receipt_are_idempotent_and_notify_parties(self):
        oid=self.paid();self.run_cmd(SELLER,'delivery.ship',{'id':oid,'courier':'Pos Laju','tracking':'TEST123'})
        did=self.u.rows('deliveries')[0]['delivery_id']
        first=self.u.one('deliveries',did)['next_auto_advance_at']
        with patch('app.services.utcnow',return_value=first):maintenance(self.u)
        self.assertEqual(self.u.one('deliveries',did)['delivery_status'],'IN_TRANSIT')
        with self.assertRaises(HTTPException):self.run_cmd(BUYER,'delivery.delivered',{'id':oid})
        with self.assertRaises(HTTPException):self.run_cmd(BUYER,'delivery.receipt',{'id':oid})
        second=self.u.one('deliveries',did)['next_auto_advance_at']
        with patch('app.services.utcnow',return_value=second):maintenance(self.u);maintenance(self.u)
        self.assertEqual(self.u.one('deliveries',did)['delivery_status'],'DELIVERED')
        self.run_cmd(BUYER,'delivery.delivered',{'id':oid})  # Legacy request is harmless after automatic delivery.
        self.assertCountEqual(self.notices('DELIVERED:'+did),['buyer','seller'])
        self.run_cmd(BUYER,'delivery.receipt',{'id':oid});self.run_cmd(BUYER,'delivery.receipt',{'id':oid})
        self.assertEqual(self.u.one('orders',oid)['order_status'],'COMPLETED')
        self.assertEqual(len(self.u.rows('trackingevents',delivery_id=did,event_type='DELIVERED')),1)
        self.assertCountEqual(self.notices('ORDER_COMPLETED:'+oid),['buyer','seller'])
        raw=self.u.snapshot_rows();n=self.u.rows('notifications',event_key='DELIVERED:'+did)[0]
        self.assertIn(oid,notification_text(n,raw)['body'])
    def test_cancelled_delivery_is_terminal_and_notifies_buyer(self):
        oid=self.paid();self.run_cmd(SELLER,'delivery.register',{'id':oid,'courier':'Pos Laju','tracking':'TEST123'})
        did=self.u.rows('deliveries')[0]['delivery_id']
        self.run_cmd(SELLER,'delivery.cancel',{'id':oid});self.run_cmd(SELLER,'delivery.cancel',{'id':oid})
        self.assertEqual(self.notices('DELIVERY_CANCELLED:'+did),['buyer'])
        with self.assertRaises(HTTPException):self.run_cmd(SELLER,'delivery.ship',{'id':oid,'courier':'Pos Laju','tracking':'NEW'})
    def test_public_reviews_do_not_expose_order_or_buyer_data(self):
        oid=self.paid();self.u.put('orders',oid,order_status='COMPLETED')
        self.run_cmd(BUYER,'review.save',{'id':oid,'rating':5,'text':'Useful review'})
        stranger=state(self.u,{'user_id':'other','role':'BUYER'})
        self.assertEqual(stranger['orders'],[]);self.assertEqual(stranger['reviews'],[])
        self.assertEqual(len(stranger['publicReviews']),1)
        self.assertEqual(set(stranger['publicReviews'][0]),{'sellerId','rating','text','createdAt'})
        self.assertEqual(stranger['publicReviews'][0]['text'],'Useful review')
        self.run_cmd(BUYER,'review.remove',{'id':oid})
        self.assertEqual(state(self.u,{'user_id':'other','role':'BUYER'})['publicReviews'],[])
    def test_refund_authorisation_and_execution_are_distinct(self):
        oid=self.paid();self.run_cmd(SELLER,'case.create',{'orderId':oid,'details':'Seller-only case text'})
        cid=self.u.rows('reportsdisputes')[0]['case_id']
        self.run_cmd(ADMIN,'case.resolve',{'id':cid,'note':'Approved adjustment','refund':15})
        buyer=state(self.u,BUYER);self.assertEqual(buyer['cases'],[])
        r=buyer['orders'][0]['refund'];self.assertEqual(r['amount'],15);self.assertFalse(r['processed']);self.assertIsNone(r['caseId'])
        self.assertNotIn('Seller-only case text',str(buyer))
        self.run_cmd(ADMIN,'refund',{'id':oid});self.run_cmd(ADMIN,'refund',{'id':oid})
        self.assertCountEqual(self.notices('REFUNDED:'+oid),['buyer','seller'])
        r=state(self.u,BUYER)['orders'][0]['refund'];self.assertTrue(r['processed']);self.assertEqual(r['amount'],15)
        # Even if the case note changes, the actual payment record is authoritative.
        self.u.put('reportsdisputes',cid,resolution_note='{"refund_amount":"20"}')
        self.assertEqual(state(self.u,BUYER)['orders'][0]['refund']['amount'],15)
    def test_settings_admin_only_persist_and_preserve_existing_deadlines(self):
        oid=self.checkout();offer=self.offer();old_order=self.u.one('orders',oid)['expires_at'];old_offer=self.u.one('offers',offer)['expires_at']
        payload={'paymentMinutes':10,'offerHours':5,'cooldownSeconds':45}
        with self.assertRaises(HTTPException):self.run_cmd(BUYER,'settings.save',payload)
        with self.assertRaises(HTTPException):self.run_cmd(ADMIN,'settings.save',dict(payload,offerHours=0))
        self.run_cmd(ADMIN,'settings.save',payload)
        self.assertEqual(state(self.u,ADMIN)['settings'],payload)
        self.assertEqual(self.u.one('orders',oid)['expires_at'],old_order);self.assertEqual(self.u.one('offers',offer)['expires_at'],old_offer)
        new=self.offer();self.assertEqual(self.u.one('offers',new)['expires_at'],NOW+timedelta(hours=5))
