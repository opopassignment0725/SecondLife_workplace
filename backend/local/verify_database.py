"""Check Supabase and exercise business writes in an explicitly rolled-back transaction.

No business rows are retained. PostgreSQL sequences may advance (normal behavior).
"""
import argparse
import sys
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from local_brain import settings
from app.database import build_engine
from app.repository import Repository, Unit, TABLES, PREFIX, utcnow
from app.services import command, maintenance
from app.views import state
from sqlalchemy import text


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--exercise', action='store_true')
    args = parser.parse_args()
    engine = None
    try:
        config = settings()
        engine = build_engine(config)
        if engine is None:
            raise RuntimeError('Missing configuration')
        with engine.connect() as c:
            tx = c.begin()
            try:
                c.execute(text("SET LOCAL statement_timeout = '20s'"))
                u = Unit(c, Repository().tables(c)); u.lock()
                assert len(u.t) == 19
                print('PASS: all 19 tables reflected')
                for prefix in [*PREFIX.values(), 'CLR']:
                    assert c.execute(text('SELECT to_regclass(:name)'), {'name': 'public.sl_' + prefix.lower() + '_seq'}).scalar()
                print('PASS: all 18 API sequences exist')
                for role in ('anon', 'authenticated'):
                    for table in TABLES:
                        for privilege in ('SELECT', 'INSERT', 'UPDATE', 'DELETE'):
                            assert not c.execute(text('SELECT has_table_privilege(:role,:name,:privilege)'), {'role':role,'name':'public.'+table,'privilege':privilege}).scalar()
                print('PASS: direct anon/authenticated table CRUD is revoked')
                if args.exercise:
                    # Fixtures are disposable inside this rollback-only transaction.
                    now = utcnow()
                    def user(role):
                        identity = u.identifier('users')
                        return u.add('users',user_id=identity,name='Rollback test',email=identity.lower()+'@rollback.invalid',password_hash='not-a-login',role=role,account_status='ACTIVE',created_at=now,review_count=0,is_trusted_seller=False)
                    buyer=user('BUYER'); seller=user('SELLER')
                    def run(name,data,actor=buyer):
                        return command(u,actor,name,data,config)
                    address=u.add('addresses',user_id=buyer['user_id'],recipient_name='Test',phone='0123456789',address_line='Test',city='Kuala Lumpur',postcode='50000',state='Kuala Lumpur',country='Malaysia',is_default=True)
                    model=u.rows('productmodels')[0]
                    run('listing.save',dict(modelId=model['model_id'],price=100,minOfferPct=80,stock=3,enabled=True,condition='Good',desc='Rollback test'),seller)
                    product=u.rows('products',seller_id=seller['user_id'])[0]
                    run('wishlist.toggle',{'id':product['product_id']})
                    run('wishlist.note',{'id':product['product_id'],'note':'Persist then delete'})
                    run('wishlist.toggle',{'id':product['product_id']})
                    assert not u.rows('wishlist',user_id=buyer['user_id'])
                    run('cart.add',{'id':product['product_id'],'qty':1})
                    cart=u.rows('cart',user_id=buyer['user_id'])[0]
                    line=u.rows('cartitems',cart_id=cart['cart_id'])[0]
                    oid=run('checkout',{'address':address['address_id'],'lines':[{'id':line['cart_item_id'],'revision':line['line_revision'],'price':100}]})['orders'][0]
                    assert u.one('products',product['product_id'])['reserved_qty']==1
                    run('payment',{'id':oid,'success':True})
                    assert u.one('products',product['product_id'])['on_hand_qty']==2
                    run('delivery.ship',{'id':oid,'courier':'Test','tracking':oid},seller)
                    delivery=u.rows('deliveries',order_id=oid)[0]
                    future=delivery['next_auto_advance_at']+timedelta(seconds=1)
                    with patch('app.services.utcnow',return_value=future):
                        maintenance(u)
                        run('delivery.delivered',{'id':oid})
                        run('delivery.receipt',{'id':oid})
                        run('review.save',{'id':oid,'rating':5,'text':'Rollback test'})
                    assert u.one('orders',oid)['order_status']=='COMPLETED'
                    assert 'password_hash' not in str(state(u,buyer))
                    print('PASS: PostgreSQL CRUD, checkout, simulated payment, delivery and review')
            finally:
                tx.rollback()
                print('ROLLBACK: no test business rows retained; sequence gaps are expected')
        return 0
    except Exception as error:
        # Never emit DB connection details or raw SQL parameters.
        detail = getattr(error, 'detail', None)
        print('FAIL:', type(error).__name__, detail or 'Check configuration, schema and network connectivity locally.')
        original = getattr(error, 'orig', error)
        message = str(original).lower()
        for label, patterns in {
            'DNS resolution': ['getaddrinfo', 'could not translate host', 'name or service not known'],
            'Authentication': ['password authentication failed', 'tenant or user not found'],
            'Network timeout/refused': ['timeout expired', 'connection refused', 'network is unreachable'],
            'TLS certificate': ['certificate verify failed'],
        }.items():
            if any(p in message for p in patterns): print('Failure category:', label)
        if getattr(original, 'sqlstate', None): print('SQLSTATE:', original.sqlstate)
        return 1
    finally:
        if engine is not None: engine.dispose()


if __name__ == '__main__':
    raise SystemExit(main())
