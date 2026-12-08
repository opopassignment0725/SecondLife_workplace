from contextlib import contextmanager
from types import SimpleNamespace
from unittest.mock import patch
import unittest
from fastapi import HTTPException
from app.api import (Registration, Credentials, SellingSetup, WorkspaceSwitch,
                     register, login, start_selling, switch_workspace, authenticate, session_actor)
from app.config import Settings
from app.security import read_token
from app.services import command
from app.views import state
from test_business_api import MemoryUnit


class MultiRoleAccountTests(unittest.TestCase):
    def setUp(self):
        self.u = MemoryUnit()
        self.settings = Settings(_env_file=None, database_url='')
        self.request = SimpleNamespace(headers={}, app=SimpleNamespace(state=SimpleNamespace(settings=self.settings)))
        @contextmanager
        def transaction(_):
            yield self.u
        self.tx = patch('app.api.transaction', transaction)
        self.tx.start()
        self.addCleanup(self.tx.stop)

    def use(self, reply):
        self.request.headers['authorization'] = 'Bearer ' + reply['token']
        return authenticate(self.request, self.u)

    def test_registration_activation_switch_and_relogin(self):
        body = Registration(name='Test Member', email='dual@example.test', password='Abcd1234')
        reply = register(body, self.request)
        uid = reply['actor']
        buyer = self.use(reply)
        self.assertEqual(buyer['role'], 'BUYER')
        with self.assertRaises(HTTPException):
            register(body, self.request)
        for mode in ('SELLER', 'ADMIN'):
            with self.assertRaises(HTTPException):
                switch_workspace(WorkspaceSwitch(mode=mode), self.request)
        with self.assertRaises(HTTPException):
            start_selling(SellingSetup(region='Selangor'), self.request)
        upgraded = start_selling(SellingSetup(region='Setapak, Kuala Lumpur'), self.request)
        self.assertEqual(upgraded['actor'], uid)
        seller = self.use(upgraded)
        self.assertEqual(seller['role'], 'SELLER')
        self.assertEqual(self.u.one('users', uid)['role'], 'SELLER')
        self.assertEqual(read_token(upgraded['token'], self.settings.auth_secret.get_secret_value())['mode'], 'SELLER')
        switched = switch_workspace(WorkspaceSwitch(mode='BUYER'), self.request)
        buyer = self.use(switched)
        self.assertEqual(buyer['stored_role'], 'SELLER')
        self.assertEqual(buyer['role'], 'BUYER')
        me = next(a for a in state(self.u, buyer)['accounts'] if a['id'] == uid)
        self.assertTrue(me['sellerEnabled'])
        self.assertEqual(me['role'], 'BUYER')
        with self.assertRaises(HTTPException):
            switch_workspace(WorkspaceSwitch(mode='ADMIN'), self.request)
        with self.assertRaises(HTTPException):
            start_selling(SellingSetup(region='Setapak, Kuala Lumpur'), self.request)
        self.assertEqual(self.use(switch_workspace(WorkspaceSwitch(mode='SELLER'), self.request))['user_id'], uid)
        self.assertEqual(login(Credentials(email=body.email, password=body.password), self.request)['role'], 'BUYER')
        self.assertEqual(len(self.u.rows('users', email=body.email)), 1)

    def test_admin_never_becomes_buyer_or_seller(self):
        admin = self.u.one('users','UID1006')
        for mode in ('BUYER','SELLER'):
            with self.assertRaises(HTTPException):
                session_actor(admin,mode)

    def test_seller_cannot_trade_with_own_listing_in_buyer_mode(self):
        seller = self.u.one('users','UID1005')
        buyer = session_actor(seller,'BUYER')
        product = self.u.rows('products',seller_id=seller['user_id'])[0]
        for name,data in [('cart.add',{'id':product['product_id'],'qty':1}),
                          ('offer.create',{'id':product['product_id'],'price':str(product['price'])})]:
            with self.assertRaises(HTTPException):
                command(self.u,buyer,name,data,self.settings)
        # Buyer-only mode cannot publish listings even with seller eligibility.
        with self.assertRaises(HTTPException):
            command(self.u,buyer,'listing.save',{},self.settings)

if __name__ == '__main__':
    unittest.main()
