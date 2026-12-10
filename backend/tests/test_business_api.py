"""Offline business tests using typed fixtures, not an alternate database platform.

These exercise business rules; PostgreSQL transaction/constraint integration is
verified separately by local/verify_database.py against Supabase.
"""
import copy
from datetime import datetime, timedelta
from decimal import Decimal
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
from fastapi import HTTPException
from app.config import Settings
from app.repository import Unit, PK, PREFIX, require
from app.security import encode_password, verify_password, issue_token, read_token
from app.services import command, maintenance
from app.views import state

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'supabase/scripts'))
from schema_contract import dictionary
from malaysia_data import DATA


class MemoryUnit(Unit):
    """Test double only: no SQL, no persistence, no concurrency guarantees."""
    def __init__(self):
        self.data={}
        for table,fields in dictionary().items():
            rows=[]
            for record in DATA[table]:
                row={}
                for key,v in record.items():
                    kind=fields[key]['kind']
                    row[key]=None if v is None else int(v) if kind=='Integer' else Decimal(v) if kind=='Decimal' else v=='TRUE' if kind=='Boolean' else datetime.fromisoformat(v) if kind=='Date / Time' else v
                rows.append(row)
            self.data[table.lower()]=rows
        self.t={t:None for t in self.data}; self.counter=5000
    def rows(self,table,**filters):
        return [dict(r) for r in self.data[table] if all(r.get(k)==v for k,v in filters.items())]
    def snapshot_rows(self):
        return {t:self.rows(t) for t in self.t}
    def one(self,table,identity,lock=False):
        rows=self.rows(table,**{PK[table]:identity});require(bool(rows),'Not found',404);return rows[0]
    def put(self,table,identity,**values):
        require(set(values) <= set(dictionary()[next(t for t in dictionary() if t.lower()==table)]), 'Unknown physical field')
        next(r for r in self.data[table] if r[PK[table]]==identity).update(values)
    def delete(self,table,identity):
        self.data[table]=[r for r in self.data[table] if r[PK[table]]!=identity]
    def identifier(self,table):
        self.counter+=1;return ('CLR' if table=='revision' else PREFIX[table])+str(self.counter)
    def add(self,table,**values):
        require(set(values) <= set(dictionary()[next(t for t in dictionary() if t.lower()==table)]), 'Unknown physical field')
        template={k:None for k in self.data[table][0]} if self.data[table] else {}
        row=dict(template,**values)
        if table in PREFIX: row.setdefault(PK[table],None);row[PK[table]]=row[PK[table]] or self.identifier(table)
        self.data[table].append(row);return dict(row)


class BusinessTests(unittest.TestCase):
    def setUp(self):
        self.u=MemoryUnit();self.settings=Settings(_env_file=None,database_url='',enable_simulated_payments=True)
        self.buyer=self.u.one('users','UID1001');self.seller=self.u.one('users','UID1005');self.admin=self.u.one('users','UID1006')
        self.u.data['cartitems']=[]
        p=self.u.one('products','PROD1001')
        self.u.stock(p,on_hand_qty=10,reserved_qty=0,listing_enabled=True)
        self.pid=p['product_id']
    def run_command(self,name,d,actor=None):
        # Reproduce the API rollback boundary in the unit double.
        before=copy.deepcopy(self.u.data)
        try:return command(self.u,actor or self.buyer,name,d,self.settings)
        except Exception:self.u.data=before;raise
    def checkout(self,offer=None):
        self.run_command('cart.add',{'id':self.pid,'qty':1})
        line=self.u.rows('cartitems')[0]
        price=self.u.one('offers',offer)['offer_price'] if offer else self.u.one('products',self.pid)['price']
        result=self.run_command('checkout',{'address':'ADD1001','lines':[{'id':line['cart_item_id'],'revision':line['line_revision'],'price':str(price),'offerId':offer}]})
        return result['orders'][0],line
    def test_complete_purchase_and_review(self):
        oid,line=self.checkout()
        self.assertEqual(self.u.one('products',self.pid)['reserved_qty'],1)
        self.run_command('payment',{'id':oid,'success':True})
        self.assertEqual(self.u.one('products',self.pid)['on_hand_qty'],9)
        self.assertEqual(self.u.rows('cartitems'),[])
        self.run_command('delivery.ship',{'id':oid,'courier':'Pos Laju','tracking':'TEST001'},self.seller)
        with self.assertRaises(HTTPException):self.run_command('delivery.delivered',{'id':oid})
        delivery=self.u.rows('deliveries',order_id=oid)[0]
        future=delivery['next_auto_advance_at']+timedelta(seconds=1)
        # Limit maintenance to the new order to avoid altering historical fixture scenarios.
        self.u.data['orders']=[o for o in self.u.data['orders'] if o['order_status']!='PENDING' or o['order_id']==oid]
        with patch('app.services.utcnow',return_value=future):maintenance(self.u)
        with self.assertRaises(HTTPException):self.run_command('delivery.delivered',{'id':oid})
        due=self.u.one('deliveries',delivery['delivery_id'])['next_auto_advance_at']
        with patch('app.services.utcnow',return_value=due):maintenance(self.u)
        self.assertEqual(self.u.one('deliveries',delivery['delivery_id'])['delivery_status'],'DELIVERED')
        self.run_command('delivery.receipt',{'id':oid})
        self.run_command('delivery.receipt',{'id':oid})
        self.assertEqual(self.u.one('orders',oid)['order_status'],'COMPLETED')
        self.assertEqual(len(self.u.rows('trackingevents',delivery_id=delivery['delivery_id'],event_type='RECEIPT_CONFIRMED')),1)
        self.run_command('review.save',{'id':oid,'rating':5,'text':'Good'})
        self.assertTrue(self.u.rows('reviews',order_id=oid))
    def test_stale_revision_rollback_and_duplicate_checkout(self):
        oid,line=self.checkout()
        payload={'address':'ADD1001','lines':[{'id':line['cart_item_id'],'revision':line['line_revision'],'price':850}]}
        before=copy.deepcopy(self.u.data)
        self.assertEqual(self.run_command('checkout',payload)['orders'],[oid])
        self.assertEqual(before,self.u.data)
        with self.assertRaises(HTTPException):self.run_command('cart.quantity',{'id':line['cart_item_id'],'revision':'CLR0000','qty':2})
    def test_cancel_is_idempotent_and_preserves_cart(self):
        oid,line=self.checkout()
        self.run_command('order.cancel',{'id':oid});self.run_command('order.cancel',{'id':oid})
        self.assertEqual(self.u.one('products',self.pid)['reserved_qty'],0)
        self.assertEqual(self.u.one('products',self.pid)['on_hand_qty'],10)
        self.assertEqual(len(self.u.rows('cartitems')),1)
    def test_payment_preserves_changed_cart_revision(self):
        oid,line=self.checkout()
        self.run_command('cart.quantity',{'id':line['cart_item_id'],'revision':line['line_revision'],'qty':2})
        result=self.run_command('payment',{'id':oid,'success':True})
        self.assertEqual(result['kept'],1)
        self.assertEqual(self.u.rows('cartitems')[0]['quantity'],2)
        self.run_command('payment',{'id':oid,'success':True})
        self.assertEqual(self.u.one('products',self.pid)['on_hand_qty'],9)
    def test_ownership_and_roles(self):
        with self.assertRaises(HTTPException):self.run_command('listing.moderate',{'id':self.pid,'enabled':False})
        with self.assertRaises(HTTPException):self.run_command('address.delete',{'id':'ADD1002'})
        oid,line=self.checkout()
        with self.assertRaises(HTTPException):self.run_command('payment',{'id':oid,'success':True},self.u.one('users','UID1002'))
    def test_expired_payment_is_rejected_without_stock_change(self):
        oid,line=self.checkout();self.u.put('orders',oid,expires_at=datetime.utcnow()-timedelta(seconds=1))
        with self.assertRaises(HTTPException):self.run_command('payment',{'id':oid,'success':True})
        self.assertEqual(self.u.one('products',self.pid)['on_hand_qty'],10)
    def test_offer_ownership_expiration_and_single_use(self):
        self.run_command('offer.create',{'id':self.pid,'price':800})
        offer=self.u.rows('offers')[-1]
        self.run_command('offer.decide',{'id':offer['offer_id'],'accept':True},self.seller)
        oid,line=self.checkout(offer['offer_id'])
        self.assertEqual(self.u.rows('payments',order_id=oid)[0]['amount'],Decimal(800))
        self.run_command('order.cancel',{'id':oid})
        with self.assertRaises(HTTPException):self.run_command('offer.withdraw',{'id':offer['offer_id']})
    def test_state_excludes_passwords_and_other_buyers_private_data(self):
        view=state(self.u,self.buyer)
        self.assertNotIn('password_encoded',str(view))
        self.assertTrue(all(a['userId']==self.buyer['user_id'] for a in view['addresses']))
        self.assertTrue(all(o['buyerId']==self.buyer['user_id'] for o in view['orders']))
        self.assertTrue(all(a['email']=='' for a in view['accounts'] if a['id']!=self.buyer['user_id']))
    def test_simulation_requires_explicit_enable(self):
        oid,_=self.checkout();self.settings.enable_simulated_payments=False
        with self.assertRaises(HTTPException):self.run_command('payment',{'id':oid,'success':True})

    def test_snapshot_survives_address_edit_and_delete(self):
        oid,_=self.checkout()
        before=self.u.one('orders',oid)['shipping_address_snapshot']
        self.run_command('address.save',dict(id='ADD1001',name='Buyer',phone='0123456789',fullAddress='Changed address',isDefault=True))
        self.run_command('address.delete',{'id':'ADD1001'})
        self.assertEqual(self.u.one('orders',oid)['shipping_address_snapshot'],before)

    def test_text_limit_rejects_without_partial_write(self):
        before=copy.deepcopy(self.u.data)
        with self.assertRaises(HTTPException):
            self.run_command('address.save',dict(name='Buyer',phone='0123456789',fullAddress='x'*121,isDefault=True))
        self.assertEqual(before,self.u.data)

    def test_checkout_replay_after_payment_and_cancelled_revision(self):
        oid,line=self.checkout()
        payload={'address':'ADD1001','lines':[{'id':line['cart_item_id'],'revision':line['line_revision'],'price':850}]}
        self.run_command('payment',{'id':oid,'success':True})
        self.assertEqual(self.run_command('checkout',payload)['orders'],[oid])
        oid,line=self.checkout()
        payload['lines'][0].update(id=line['cart_item_id'],revision=line['line_revision'])
        self.run_command('order.cancel',{'id':oid})
        with self.assertRaises(HTTPException): self.run_command('checkout',payload)
        payload['lines'][0]['revision']=self.u.one('cartitems',line['cart_item_id'])['line_revision']
        self.assertNotEqual(payload['lines'][0]['revision'],line['line_revision'])
        self.assertNotEqual(self.run_command('checkout',payload)['orders'],[oid])

    def test_review_restores_same_record_and_derived_rating(self):
        order=next(o for o in self.u.rows('orders') if o['order_status']=='COMPLETED')
        buyer=self.u.one('users',order['buyer_id'])
        def save(rating): self.run_command('review.save',{'id':order['order_id'],'rating':rating,'text':'Updated'},buyer)
        save(4); original=self.u.rows('reviews',order_id=order['order_id'])[0]['review_id']
        self.run_command('review.remove',{'id':order['order_id']},buyer)
        save(5)
        rows=self.u.rows('reviews',order_id=order['order_id'])
        self.assertEqual(len(rows),1);self.assertEqual(rows[0]['review_id'],original)
        self.assertIsNone(rows[0]['removed_at'])
        self.assertNotIn('reputation_score',self.u.one('users',order['seller_id']))
        self.assertGreater(next(a for a in state(self.u,buyer)['accounts'] if a['id']==order['seller_id'])['reviewCount'],0)

    def test_partial_refund_authorization_and_single_execution(self):
        oid,_=self.checkout();self.run_command('payment',{'id':oid,'success':True})
        with self.assertRaises(HTTPException):self.run_command('refund',{'id':oid},self.admin)
        self.run_command('case.create',{'orderId':oid,'details':'Missing accessory'})
        case=self.u.rows('reportsdisputes',order_id=oid)[0]
        self.run_command('case.resolve',{'id':case['case_id'],'note':'Partial refund approved','refund':100},self.admin)
        self.assertLessEqual(len(self.u.one('reportsdisputes',case['case_id'])['resolution_note']),120)
        self.run_command('refund',{'id':oid},self.admin)
        before=copy.deepcopy(self.u.data)
        self.run_command('refund',{'id':oid},self.admin)
        self.assertEqual(before,self.u.data)
        p=self.u.rows('payments',order_id=oid)[0]
        self.assertEqual(p['refund_amount'],Decimal(100));self.assertEqual(p['payment_status'],'REFUNDED')
        self.assertNotIn('refund_status',p)

    def test_resolution_rejects_overflow_including_json_overhead(self):
        oid,_=self.checkout();self.run_command('payment',{'id':oid,'success':True})
        self.run_command('case.create',{'orderId':oid,'details':'Issue'})
        case=self.u.rows('reportsdisputes',order_id=oid)[0]
        with self.assertRaises(HTTPException):self.run_command('case.resolve',{'id':case['case_id'],'note':'x'*120,'refund':1},self.admin)
        self.assertEqual(self.u.one('reportsdisputes',case['case_id'])['case_status'],'OPEN')


class SecurityTests(unittest.TestCase):
    def test_codebook_boundaries_and_invalid_credentials(self):
        from app.security import CODEBOOK, valid_password
        codes=[code for group in CODEBOOK.values() for code in group]
        self.assertEqual(len(CODEBOOK),73);self.assertEqual(len(set(codes)),219)
        self.assertNotIn('aaa',codes)
        for char in CODEBOOK:
            for length in (8,12):
                password=char*length;encoded=encode_password(password)
                self.assertEqual(len(encoded),length*3)
                self.assertRegex(encoded,r'^[a-zA-Z0-9$#]+$')
                self.assertTrue(verify_password(password,encoded))
        for password in ('short','x'*13,'abcdefgh ','abcdefgh中'):
            self.assertFalse(valid_password(password))
            with self.assertRaises(ValueError):encode_password(password)
    def test_password_and_token_tampering(self):
        encoded=encode_password('Testpass12')
        self.assertTrue(verify_password('Testpass12',encoded))
        self.assertFalse(verify_password('wrong',encoded))
        self.assertFalse(verify_password('secondlife1','$2b$12$DEMO_HASH_1'))
        token=issue_token({'user_id':'UID1001','password_encoded':encoded},'test-secret')
        self.assertEqual(read_token(token,'test-secret')['sub'],'UID1001')
        with self.assertRaises(ValueError):read_token(token+'x','test-secret')
        with patch('app.security.time.time',return_value=99999999999):
            with self.assertRaises(ValueError):read_token(token,'test-secret')


if __name__=='__main__':unittest.main()
