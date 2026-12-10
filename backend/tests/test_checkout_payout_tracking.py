"""Focused offline regression tests for partial checkout, payout and tracking.
These use an in-memory test double; no live Supabase writes or real waits.
"""
import copy
from datetime import timedelta
from decimal import Decimal
from unittest import TestCase
from unittest.mock import patch
from fastapi import HTTPException
from app.services import command, maintenance
from app.views import state, resolution
from test_final_stabilization import OfflineUnit, NOW, SETTINGS, BUYER, SELLER, ADMIN


class CheckoutPayoutTrackingTests(TestCase):
    def setUp(self):
        self.u=OfflineUnit()
        self.u.put('products','product',on_hand_qty=30,price=Decimal('79'))
        self.u.put('cartitems','line',quantity=17)
        self.clock=patch('app.services.utcnow',return_value=NOW); self.clock.start(); self.addCleanup(self.clock.stop)
    def cmd(self, actor, name, data):
        # Model a real transaction rollback for rejected commands.
        before=copy.deepcopy(self.u.data)
        try:return command(self.u,actor,name,data,SETTINGS)
        except Exception:self.u.data=before;raise
    def request(self, qty=5):
        return {'address':'ship','lines':[{'id':'line','revision':self.u.one('cartitems','line')['line_revision'],'price':'79.00','qty':qty}]}
    def order(self, qty=5):return self.cmd(BUYER,'checkout',self.request(qty))['orders'][0]
    def pay(self, oid):return self.cmd(BUYER,'payment',{'id':oid,'success':True})
    def paid(self):oid=self.order();self.pay(oid);return oid
    def case(self,oid):
        self.cmd(BUYER,'case.create',{'orderId':oid,'details':'Test dispute'})
        return self.u.rows('reportsdisputes')[-1]['case_id']
    def resolve(self,cid,amount,note='Approved test payout'):return self.cmd(ADMIN,'case.resolve',{'id':cid,'refund':amount,'note':note})
    def delivery(self,oid):return self.u.rows('deliveries',order_id=oid)[0]
    def test_17_buy_5_keep_12_and_replay(self):
        payload=self.request();oid=self.cmd(BUYER,'checkout',payload)['orders'][0]
        self.assertEqual(self.u.one('cartitems','line')['quantity'],17)
        self.assertEqual(self.u.rows('orderitems',order_id=oid)[0]['quantity'],5)
        self.assertEqual(self.u.rows('payments',order_id=oid)[0]['amount'],Decimal('395'))
        self.assertEqual(self.u.one('products','product')['reserved_qty'],5)
        self.assertEqual(self.cmd(BUYER,'checkout',payload)['orders'],[oid])
        with self.assertRaises(HTTPException):self.cmd(BUYER,'checkout',dict(payload,lines=[dict(payload['lines'][0],qty=6)]))
        result=self.pay(oid);self.assertEqual(result['kept'],1);self.assertEqual(result['removed'],0);self.assertEqual(result['removedUnits'],5);self.assertEqual(result['remainingUnits'],12)
        cart=self.u.one('cartitems','line');self.assertEqual(cart['quantity'],12);self.assertNotEqual(cart['line_revision'],payload['lines'][0]['revision'])
        self.pay(oid);self.assertEqual(self.u.one('cartitems','line')['quantity'],12)
        self.assertEqual(self.u.one('products','product')['on_hand_qty'],25)
        self.assertEqual(self.u.one('products','product')['reserved_qty'],0)
        self.assertEqual(self.cmd(BUYER,'checkout',payload)['orders'],[oid])
        second=self.order(12);self.assertNotEqual(oid,second);self.pay(second);self.assertEqual(self.u.rows('cartitems'),[])
    def test_reject_invalid_quantity_stock_and_price(self):
        for qty in (0,-1,18,5.5,True,'5'):
            with self.subTest(qty=qty),self.assertRaises(HTTPException):self.cmd(BUYER,'checkout',self.request(qty))
        self.u.put('products','product',on_hand_qty=4)
        with self.assertRaises(HTTPException):self.order(5)
        self.assertFalse(self.u.rows('orders'))
        self.u.put('products','product',on_hand_qty=30)
        payload=self.request();payload['lines'][0]['price']='1.00'
        with self.assertRaises(HTTPException):self.cmd(BUYER,'checkout',payload)
    def test_can_buy_part_when_cart_quantity_exceeds_available_stock(self):
        self.u.put('products','product',on_hand_qty=8)
        oid=self.order(5);self.pay(oid)
        self.assertEqual(self.u.one('cartitems','line')['quantity'],12)
        self.assertEqual(self.u.one('products','product')['on_hand_qty'],3)
    def test_decline_cancel_and_timeout_keep_every_unit(self):
        self.u.put('platformsettings','payment_timeout_seconds',setting_value='1800')
        old=self.request();oid=self.cmd(BUYER,'checkout',old)['orders'][0]
        self.assertFalse(self.cmd(BUYER,'payment',{'id':oid,'success':False})['ok'])
        self.assertEqual(self.u.one('cartitems','line')['quantity'],17)
        self.cmd(BUYER,'order.cancel',{'id':oid})
        self.assertEqual(self.u.one('cartitems','line')['quantity'],17)
        with self.assertRaises(HTTPException):self.cmd(BUYER,'checkout',old)
        again=self.order();self.assertNotEqual(again,oid)
        with patch('app.services.utcnow',return_value=NOW+timedelta(minutes=30,seconds=1)):
            maintenance(self.u);maintenance(self.u)
            with self.assertRaises(HTTPException):self.pay(again)
        self.assertEqual(self.u.one('cartitems','line')['quantity'],17)
        self.assertEqual(self.u.one('products','product')['reserved_qty'],0)
        self.assertEqual(self.u.one('products','product')['on_hand_qty'],30)
        self.assertEqual(self.u.one('orders',again)['cancellation_reason'],'PAYMENT_TIMEOUT')
        self.assertNotEqual(self.order(),again)
    def test_batch_quantity_and_stale_revision_rollback(self):
        self.u.add('products',**dict(self.u.one('products','product'),product_id='other-product'))
        self.u.add('cartitems',cart_item_id='line2',cart_id='cart',product_id='other-product',quantity=2,line_revision='CLR0002',item_status='ACTIVE')
        first={'id':'line','revision':'CLR0001','qty':20};second={'id':'line2','revision':'CLR0002','qty':3}
        with self.assertRaises(HTTPException):self.cmd(BUYER,'cart.quantities',{'lines':[first,dict(second,revision='STALE')]})
        self.assertEqual(self.u.one('cartitems','line')['quantity'],17)
        self.cmd(BUYER,'cart.quantities',{'lines':[first,second]})
        self.assertEqual(self.u.one('cartitems','line')['quantity'],20);self.assertEqual(self.u.one('cartitems','line2')['quantity'],3)
        with self.assertRaises(HTTPException):self.cmd(BUYER,'cart.quantities',{'lines':[first,first]})
        with self.assertRaises(HTTPException):self.cmd(SELLER,'cart.quantities',{'lines':[first]})
    def test_newer_cart_revision_survives_payment(self):
        oid=self.order();self.cmd(BUYER,'cart.quantity',{'id':'line','revision':'CLR0001','qty':19});self.pay(oid)
        self.assertEqual(self.u.one('cartitems','line')['quantity'],19)
    def test_triple_payout_separates_principal_and_extra(self):
        oid=self.paid();cid=self.case(oid)
        self.resolve(cid,'1185.00')
        pending=state(self.u,ADMIN)['orders'][0]['refund'];self.assertEqual((pending['amount'],pending['refundAmount'],pending['compensationAmount']),(1185,395,790));self.assertFalse(pending['processed'])
        self.assertEqual(self.u.rows('payments')[0]['payment_status'],'SUCCESS')
        self.cmd(ADMIN,'refund',{'id':oid});self.cmd(ADMIN,'refund',{'id':oid})
        p=self.u.rows('payments')[0];self.assertEqual(p['refund_amount'],Decimal('395.00'));self.assertEqual(p['payment_status'],'REFUNDED')
        self.assertTrue(resolution(self.u.one('reportsdisputes',cid)['resolution_note'])['compensated'])
        for actor in (ADMIN,BUYER,SELLER):
            r=state(self.u,actor)['orders'][0]['refund'];self.assertEqual((r['amount'],r['refundAmount'],r['compensationAmount']),(1185,395,790));self.assertTrue(r['processed'])
        self.assertEqual(len(self.u.rows('notifications',event_key='REFUNDED:'+oid)),2)
        with self.assertRaises(HTTPException):self.resolve(self.case(oid),'1.00')
    def test_refund_only_and_non_dispute(self):
        oid=self.paid();cid=self.case(oid)
        self.cmd(BUYER,'case.create',{'caseType':'PRODUCT_REPORT','subjectId':'product','details':'Report'})
        product_case=self.u.rows('reportsdisputes')[-1]['case_id']
        with self.assertRaises(HTTPException):self.resolve(product_case,'1.00')
        self.resolve(product_case,0)
        with self.assertRaises(HTTPException):self.resolve(cid,'1185.01')
        with self.assertRaises(HTTPException):self.resolve(cid,'0.001')
        self.resolve(cid,'197.50','1')
        with self.assertRaises(HTTPException):self.resolve(self.case(oid),'1.00')
        self.cmd(ADMIN,'refund',{'id':oid});r=state(self.u,BUYER)['orders'][0]['refund']
        self.assertEqual((r['amount'],r['refundAmount'],r['compensationAmount']),(197.5,197.5,0))
    def test_unpaid_or_non_admin_payout_rejected(self):
        oid=self.order()
        self.u.add('reportsdisputes',reporter_id='buyer',case_type='ORDER_DISPUTE',order_id=oid,description='Test',case_status='OPEN',created_at=NOW)
        cid=self.u.rows('reportsdisputes')[0]['case_id']
        with self.assertRaises(HTTPException):self.resolve(cid,'1.00')
        with self.assertRaises(HTTPException):self.cmd(BUYER,'case.resolve',{'id':cid,'refund':0,'note':'Unauthorized'})
    def test_resolution_budget_reserves_execution_marker(self):
        oid=self.paid();cid=self.case(oid)
        with self.assertRaises(HTTPException) as err:self.resolve(cid,'1185.00','x'*120)
        self.assertIn('too long',err.exception.detail)
        self.resolve(cid,'1185.00','Counterfeit (test)')
        self.cmd(ADMIN,'refund',{'id':oid})
        self.assertLessEqual(len(self.u.one('reportsdisputes',cid)['resolution_note']),120)
    def test_automatic_delivery_no_manual_delivery_and_no_duplicate_events(self):
        oid=self.paid()
        with patch('app.services.deadlines',return_value=(NOW+timedelta(seconds=4),NOW+timedelta(seconds=14))):
            self.cmd(SELLER,'delivery.ship',{'id':oid,'courier':'Pos Laju','tracking':'TEST-123'})
            first=self.delivery(oid)['next_auto_advance_at'];self.assertEqual(first,NOW+timedelta(seconds=4))
            with patch('app.services.utcnow',return_value=first-timedelta(seconds=1)):maintenance(self.u)
            self.assertEqual(self.delivery(oid)['delivery_status'],'SHIPPED')
            with patch('app.services.utcnow',return_value=first):maintenance(self.u);maintenance(self.u)
            d=self.delivery(oid);self.assertEqual(d['delivery_status'],'IN_TRANSIT');self.assertEqual(d['next_auto_advance_at'],first+timedelta(seconds=10))
        with self.assertRaises(HTTPException):self.cmd(BUYER,'delivery.delivered',{'id':oid})
        with self.assertRaises(HTTPException):self.cmd(BUYER,'delivery.receipt',{'id':oid})
        with patch('app.services.utcnow',return_value=d['next_auto_advance_at']):
            maintenance(self.u);maintenance(self.u)
            self.assertEqual(self.delivery(oid)['delivery_status'],'DELIVERED')
            self.assertEqual(self.u.one('orders',oid)['order_status'],'PAID')
            events=state(self.u,BUYER)['events'];self.assertEqual([e['source'] for e in events if e['type']=='DELIVERED'],['SYSTEM'])
            self.cmd(BUYER,'delivery.receipt',{'id':oid});self.cmd(BUYER,'delivery.receipt',{'id':oid})
        self.assertEqual(self.u.one('orders',oid)['order_status'],'COMPLETED')
        self.assertEqual(len(self.u.rows('trackingevents',delivery_id=d['delivery_id'],event_type='DELIVERED')),1)
        self.assertEqual(len(self.u.rows('notifications',event_key='DELIVERED:'+d['delivery_id'])),2)
    def test_legacy_transit_deadline_is_repaired_once(self):
        oid=self.paid();self.cmd(SELLER,'delivery.ship',{'id':oid,'courier':'Pos Laju','tracking':'TEST-123'})
        d=self.delivery(oid);first=d['next_auto_advance_at']
        self.u.put('deliveries',d['delivery_id'],delivery_status='IN_TRANSIT')
        shipped=self.u.rows('trackingevents',delivery_id=d['delivery_id'],event_type='SHIPPED')[0]
        self.u.put('trackingevents',shipped['event_id'],remarks='SHIPPED')
        self.u.add('trackingevents',delivery_id=d['delivery_id'],event_type='IN_TRANSIT',event_time=first,remarks='IN_TRANSIT')
        with patch('app.services.utcnow',return_value=first):
            maintenance(self.u);maintenance(self.u)
        due=self.delivery(oid)['next_auto_advance_at'];self.assertEqual(due,first+timedelta(seconds=60))
        with patch('app.services.utcnow',return_value=due):maintenance(self.u)
        self.assertEqual(self.delivery(oid)['delivery_status'],'DELIVERED')
