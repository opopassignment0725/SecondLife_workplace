"""Regression tests for checkout address selection and listing stock; no live database."""
from decimal import Decimal
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch
from fastapi import HTTPException
from app.services import command

class BusinessImprovements(unittest.TestCase):
    def setUp(self):
        self.u=Mock()
        self.u.one.return_value={'model_id':'MOD0001'}
        self.seller={'user_id':'UID0001','role':'SELLER'}
        self.buyer={'user_id':'UID0001','role':'BUYER'}
        self.settings=SimpleNamespace()
        self.listing={'modelId':'MOD0001','price':50,'minOfferPct':80,'stock':1,'condition':'Good','desc':'Test','enabled':True,'imageUrl':'https://example.com/item.jpg'}
    def test_new_listing_requires_positive_stock(self):
        for stock in (0,-1,1.5,True):
            with self.subTest(stock=stock), self.assertRaises(HTTPException):
                command(self.u,self.seller,'listing.save',dict(self.listing,stock=stock),self.settings)
        self.u.add.assert_not_called()
    def test_positive_stock_creates_listing(self):
        with patch('app.photo_upload.verify_receipt'):
            command(self.u,self.seller,'listing.save',self.listing,self.settings)
        self.assertEqual(self.u.add.call_args.kwargs['on_hand_qty'],1)
    def test_restock_sold_listing_keeps_identity_and_respects_moderation(self):
        old={'product_id':'PROD0001','model_id':'MOD0001','seller_id':'UID0001','on_hand_qty':0,'reserved_qty':0,'listing_enabled':True,'image_url':self.listing['imageUrl']}
        self.u.one.side_effect=lambda table,*a,**kw: {'model_id':'MOD0001'} if table=='productmodels' else old
        command(self.u,self.seller,'listing.save',dict(self.listing,id='PROD0001',stock=3),self.settings)
        self.assertEqual(self.u.stock.call_args.args[0]['product_id'],'PROD0001')
        self.assertEqual(self.u.stock.call_args.kwargs['on_hand_qty'],3)
        self.u.add.assert_not_called()
        old['listing_enabled']=False
        with self.assertRaises(HTTPException):
            command(self.u,self.seller,'listing.save',dict(self.listing,id='PROD0001',stock=3),self.settings)
    def test_checkout_can_select_exact_new_address_id(self):
        with patch('app.services.extended',return_value=True),patch('app.services.address_command',return_value='ADD0007') as save:
            self.assertEqual(command(self.u,self.buyer,'address.save',{},self.settings),{'ok':True,'addressId':'ADD0007'})
            save.assert_called_once_with(self.u,self.buyer,'address.save',{})
