from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import patch
import unittest
from fastapi import HTTPException
from app.api import Registration, register, SellingSetup, start_selling, session_actor
from app.services import command
from app.views import state
from app.config import Settings
from test_business_api import MemoryUnit

class SellerRegionTests(unittest.TestCase):
    def setUp(self):
        self.u = MemoryUnit()
        self.config = Settings(_env_file=None,database_url='')
        self.seller = self.u.one('users','UID1005')

    def test_seller_profile_requires_real_region(self):
        for value in (None, '', ' ', 'A', 'x'*121):
            with self.subTest(value=value):
                with self.assertRaises(HTTPException):
                    command(self.u,self.seller,'profile',{'name':'Seller','email':'seller@example.com','region':value},self.config)
        command(self.u,self.seller,'profile',{'name':'Seller','email':'seller@example.com','region':'  Setapak , Kuala Lumpur  '},self.config)
        self.assertEqual(self.u.one('users',self.seller['user_id'])['region'],'Setapak, Kuala Lumpur')
        buyer=self.u.one('users','UID1001')
        public=next(a for a in state(self.u,buyer)['accounts'] if a['id']==self.seller['user_id'])
        self.assertEqual(public['region'],'Setapak, Kuala Lumpur')
        self.assertEqual(public['email'],'')

    def test_registration_defaults_to_buyer_and_selling_requires_region(self):
        @contextmanager
        def transaction(_): yield self.u
        request=SimpleNamespace(app=SimpleNamespace(state=SimpleNamespace(settings=self.config)))
        with patch('app.api.transaction',transaction):
            with self.assertRaises(HTTPException):
                register(Registration(name='New Seller',email='new@example.com',password='Abcd1234',role='SELLER'),request)
            result=register(Registration(name='New User',email='new@example.com',password='Abcd1234'),request)
            uid=result['actor']
            self.assertEqual(result['role'],'BUYER')
            self.assertIsNone(self.u.one('users',uid)['region'])
            with patch('app.api.authenticate',side_effect=lambda r,u:session_actor(u.one('users',uid),'BUYER')):
                with self.assertRaises(HTTPException):
                    start_selling(SellingSetup(region='Selangor'),request)
                result=start_selling(SellingSetup(region='Setapak, Kuala Lumpur'),request)
            self.assertEqual(result['actor'],uid)
            self.assertEqual(result['role'],'SELLER')
            self.assertEqual(self.u.one('users',uid)['region'],'Setapak, Kuala Lumpur')

    def test_legacy_location_not_invented(self):
        self.assertIsNone(self.seller['region'])
        public=next(a for a in state(self.u,self.u.one('users','UID1001'))['accounts'] if a['id']==self.seller['user_id'])
        self.assertIsNone(public['region'])

    def test_invalid_partial_and_oversized_locations_rejected(self):
        from app.region import seller_region
        for value in ('Selangor', ', Selangor', 'Setapak, Unknown', 'A, B, Selangor', 'x'*119 + ', Selangor'):
            with self.subTest(value=value), self.assertRaises(HTTPException):
                seller_region(value)
        self.assertEqual(seller_region(' Setapak,kuala lumpur '), 'Setapak, Kuala Lumpur')
