"""Isolated tests of the new address extension; no Supabase credentials needed."""
import copy
from contextlib import contextmanager
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from fastapi import HTTPException
from app.addresses import address_values, address_command, dispatch_snapshot
from app.api import Registration, SellingSetup, register, start_selling, authenticate
from app.config import Settings


class Unit:
    def __init__(self):
        self.data={'users':[],'addresses':[]}
        self.t={'addresses':SimpleNamespace(c={'address_parts':None})}
    def rows(self,table,**filters):
        return [copy.deepcopy(r) for r in self.data[table] if all(r.get(k)==v for k,v in filters.items())]
    def key(self,table):return 'user_id' if table=='users' else 'address_id'
    def one(self,table,identity):return self.rows(table,**{self.key(table):identity})[0]
    def add(self,table,**values):
        row=dict(values,**{self.key(table):('UID' if table=='users' else 'ADD')+str(len(self.data[table])+5000)})
        self.data[table].append(copy.deepcopy(row));return row
    def put(self,table,identity,**values):
        next(r for r in self.data[table] if r[self.key(table)]==identity).update(copy.deepcopy(values))
    def delete(self,table,identity):self.data[table]=[r for r in self.data[table] if r[self.key(table)]!=identity]


def addr(label='Home',city='Kajang',postcode='43000',state='Selangor'):
    return {'name':'Test Member','phone':'0123456789','label':label,'parts':{'house':'No. 18','street':'Jalan Contoh','city':city,'state':state,'postcode':postcode}}


class AddressPreferencesTests(unittest.TestCase):
    def setUp(self):
        self.u=Unit();self.request=SimpleNamespace(headers={},app=SimpleNamespace(state=SimpleNamespace(settings=Settings(_env_file=None,database_url=''))))
        @contextmanager
        def transaction(_):
            old=copy.deepcopy(self.u.data)
            try:yield self.u
            except Exception:self.u.data=old;raise
        self.tx=patch('app.api.transaction',transaction);self.tx.start();self.addCleanup(self.tx.stop)
    def register(self,email='test@example.test',address=None):
        reply=register(Registration(name='Test Member',email=email,password='Abcd1234',address=address),self.request)
        self.request.headers['authorization']='Bearer '+reply['token'];return reply['actor']
    def actor(self):return authenticate(self.request,self.u)
    def activate(self,**kwargs):
        reply=start_selling(SellingSetup(**kwargs),self.request);self.request.headers['authorization']='Bearer '+reply['token'];return reply
    def test_register_with_address_and_reuse(self):
        uid=self.register(address=addr());home=self.u.rows('addresses',user_id=uid)[0]
        self.assertTrue(home['is_default']);self.assertFalse(home['is_default_dispatch'])
        self.assertEqual(self.activate(addressId=home['address_id'])['actor'],uid)
        row=self.u.one('addresses',home['address_id']);self.assertTrue(row['is_default'] and row['is_default_dispatch'])
        self.assertEqual(self.u.one('users',uid)['region'],'Kajang, Selangor')
    def test_separate_dispatch_and_shipping(self):
        uid=self.register(address=addr());home=self.u.rows('addresses',user_id=uid)[0]
        self.activate(address=addr('Company','Nilai','71800','Negeri Sembilan'))
        company=next(a for a in self.u.rows('addresses',user_id=uid) if a['is_default_dispatch'])
        self.assertFalse(company['is_default']);self.assertTrue(self.u.one('addresses',home['address_id'])['is_default'])
        snap=dispatch_snapshot(self.u,uid)
        address_command(self.u,self.actor(),'address.dispatch',{'id':home['address_id']})
        self.assertEqual(snap['fullAddress'],address_values(addr('Company','Nilai','71800','Negeri Sembilan'))['full_address'])
        self.assertTrue(self.u.one('addresses',home['address_id'])['is_default']);self.assertFalse(self.u.one('addresses',company['address_id'])['is_default_dispatch'])
    def test_skip_and_require_dispatch(self):
        uid=self.register();self.assertEqual(self.u.rows('addresses',user_id=uid),[])
        with self.assertRaises(HTTPException):self.activate(region='Kajang, Selangor')
        self.activate(address=addr('Company'));row=self.u.rows('addresses',user_id=uid)[0]
        self.assertTrue(row['is_default_dispatch']);self.assertFalse(row['is_default'])
    def test_foreign_address_and_admin_denied(self):
        uid=self.register(address=addr());home=self.u.rows('addresses',user_id=uid)[0];other=self.register('other@example.test')
        with self.assertRaises(HTTPException):self.activate(addressId=home['address_id'])
        with self.assertRaises(HTTPException):address_command(self.u,self.actor(),'address.default',{'id':home['address_id']})
        with self.assertRaises(HTTPException):address_command(self.u,{'role':'ADMIN','user_id':other},'address.save',addr())
    def test_dispatch_delete_and_edit(self):
        uid=self.register(address=addr());home=self.u.rows('addresses',user_id=uid)[0];self.activate(addressId=home['address_id'])
        with self.assertRaises(HTTPException):address_command(self.u,self.actor(),'address.delete',{'id':home['address_id']})
        address_command(self.u,self.actor(),'address.save',dict(addr('Home','Nilai','71800','Negeri Sembilan'),id=home['address_id']))
        self.assertEqual(self.u.one('users',uid)['region'],'Nilai, Negeri Sembilan')
    def test_invalid_address_rolls_back(self):
        with self.assertRaises(HTTPException):self.register(address=addr(postcode='123'))
        self.assertEqual(self.u.rows('users'),[])
    def test_length_and_postcode(self):
        a=addr();a['parts']['building']='x'*100;a['parts']['street']='x'*120
        with self.assertRaises(HTTPException):address_values(a)
        self.assertIn('43000 Kajang, Selangor, Malaysia',address_values(addr())['full_address'])
