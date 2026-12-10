"""Offline UI data contract checks; no database connection."""
from datetime import datetime
from decimal import Decimal
from unittest import TestCase
from app.views import state

class UIDataTests(TestCase):
    def setUp(self):
        now=datetime(2026,12,9)
        self.raw={k:[] for k in ('users','categories','productmodels','orders','orderitems','wishlist','cart','cartitems','offers','products','offerredemptions','payments','deliveries','reportsdisputes','reviews','trackingevents','addresses','notifications','platformsettings')}
        self.raw['users']=[dict(user_id=i,name=i,email=i+'@example.test',role=r,account_status='ACTIVE',created_at=now) for i,r in [('buyer','BUYER'),('seller','SELLER'),('other','BUYER'),('admin','ADMIN')]]
        self.raw['categories']=[dict(category_id='cat',category_name='Books')]
        self.raw['productmodels']=[dict(model_id='m',category_id='cat',model_name='Book',model_description='Book')]
        self.raw['products']=[dict(product_id='p',model_id='m',seller_id='seller',condition='Good',price=Decimal('79.00'),minimum_offer_price=Decimal('63.19'),on_hand_qty=1,reserved_qty=0,listing_enabled=True,appearance_note='')]
        self.raw['orders']=[dict(order_id='o',buyer_id='buyer',seller_id='seller',order_status='PAID',recipient_name_snapshot='Name, With Comma',phone_snapshot='0123456789',shipping_address_snapshot='10, Test Road',dispatch_address_snapshot={'name':'Sender','phone':'0191234567','fullAddress':'Private sender address'},created_at=now,expires_at=now,cancellation_reason=None)]
        self.raw['orderitems']=[dict(order_id='o',product_id='p',product_title_snapshot='Original book name',quantity=1,unit_price_snapshot=Decimal('79.00'))]
        self.raw['platformsettings']=[dict(setting_key=k,setting_value=str(v)) for k,v in [('trusted_seller_min_reviews',3),('trusted_seller_min_rating',4),('payment_timeout_seconds',1800),('offer_expiration_seconds',86400),('delivery_cooldown_seconds',60)]]
    def snapshot_rows(self):return self.raw
    def test_contact_snapshot_and_privacy(self):
        buyer=state(self,{'user_id':'buyer','role':'BUYER'})['orders'][0]
        self.assertEqual(buyer['shippingContact'],{'name':'Name, With Comma','phone':'0123456789','fullAddress':'10, Test Road'})
        self.assertNotIn('dispatchAddress',buyer)
        self.assertEqual(buyer['lines'][0]['title'],'Original book name')
        seller=state(self,{'user_id':'seller','role':'SELLER'})['orders'][0]
        self.assertEqual(seller['dispatchAddress']['fullAddress'],'Private sender address')
        self.assertEqual(state(self,{'user_id':'other','role':'BUYER'})['orders'],[])
    def test_minimum_offer_price_is_authoritative(self):
        product=state(self,{'user_id':'other','role':'BUYER'})['products'][0]
        self.assertEqual(product['minimumOfferPrice'],63.19)
