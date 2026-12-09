"""Offline checks; actual PostgreSQL integration is a separate acceptance test."""
from datetime import datetime
from decimal import Decimal
from unittest import TestCase, mock
from sqlalchemy import Table, Column, MetaData, String, DateTime, Numeric, Boolean
from sqlalchemy.dialects.postgresql import JSONB, dialect
from app.repository import Unit
from app.api import WorkspaceSwitch, switch_workspace

class SnapshotPerformanceTests(TestCase):
    def test_one_statement_preserves_native_types_and_nulls(self):
        meta=MetaData(schema='public')
        users=Table('users',meta,Column('user_id',String,primary_key=True),Column('created_at',DateTime),Column('active',Boolean))
        orders=Table('orders',meta,Column('order_id',String,primary_key=True),Column('amount',Numeric),Column('dispatch_address_snapshot',JSONB))
        addresses=Table('addresses',meta,Column('address_id',String,primary_key=True))
        now=datetime(2026,12,9,1,2,3)
        conn=mock.Mock()
        conn.execute.return_value.one.return_value=(['UID0001','UID0002'],[now,None],[True,False],['ORD0001'],[Decimal('0.10')],[{'name':'Sender'}],None)
        result=Unit(conn,{'users':users,'orders':orders,'addresses':addresses}).snapshot_rows()
        conn.execute.assert_called_once()
        self.assertEqual(result['users'][1],{'user_id':'UID0002','created_at':None,'active':False})
        self.assertEqual(result['users'][0]['created_at'],now)
        self.assertIsInstance(result['orders'][0]['amount'],Decimal)
        self.assertEqual(result['orders'][0]['dispatch_address_snapshot'],{'name':'Sender'})
        self.assertEqual(result['addresses'],[])
        sql=str(conn.execute.call_args.args[0].compile(dialect=dialect()))
        self.assertIn('array_agg(public.users.created_at ORDER BY public.users.user_id)',sql)
        self.assertIn('JOIN',sql)
    def test_switch_state_is_optional_and_uses_target_permissions(self):
        from contextlib import contextmanager
        actor={'user_id':'UID0001','role':'BUYER','stored_role':'SELLER'}
        unit=mock.Mock(); req=mock.Mock()
        @contextmanager
        def tx(app): yield unit
        with mock.patch('app.api.transaction',tx),mock.patch('app.api.authenticate',return_value=actor),mock.patch('app.api.session_reply',return_value={'role':'SELLER'}),mock.patch('app.api.state',return_value={'actor':'UID0001'}) as view:
            result=switch_workspace(WorkspaceSwitch(mode='SELLER',includeState=True),req)
            self.assertEqual(result['state'],{'actor':'UID0001'})
            self.assertEqual(view.call_args.args[1]['role'],'SELLER')
            unit.one.assert_not_called()
            view.reset_mock()
            switch_workspace(WorkspaceSwitch(mode='SELLER'),req)
            view.assert_not_called()
