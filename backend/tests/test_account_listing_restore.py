"""Offline tests for independent account and listing restriction."""
from unittest import TestCase
from fastapi import HTTPException
from test_final_stabilization import OfflineUnit, ADMIN, BUYER, SETTINGS
from app.services import command
from app.views import state


class AccountListingRestoreTests(TestCase):
    def setUp(self):
        self.u = OfflineUnit()
        base = self.u.one('products', 'product')
        for pid, enabled, stock in [('disabled', False, 4), ('sold', True, 0), ('reserved', True, 2), ('second', True, 3)]:
            self.u.data['products'].append(dict(base, product_id=pid, listing_enabled=enabled,
                on_hand_qty=stock, reserved_qty=stock if pid == 'reserved' else 0))

    def cmd(self, actor, name, **data):
        return command(self.u, actor, name, data, SETTINGS)

    def status(self, status):
        self.cmd(ADMIN, 'account.status', id='seller', status=status)

    def flags(self):
        return {p['product_id']: p['listing_enabled'] for p in self.u.rows('products')}

    def buyer_products(self):
        return {p['id']: p for p in state(self.u, BUYER)['products']}

    def test_suspend_restore_preserves_individual_flags_and_stock(self):
        before = self.u.rows('products')
        self.status('SUSPENDED')
        self.assertEqual(self.u.rows('products'), before)
        self.assertFalse(self.buyer_products()['product']['enabled'])  # retained cart reference
        self.assertNotIn('second', self.buyer_products())
        self.status('ACTIVE')
        self.assertEqual(self.u.rows('products'), before)
        self.assertTrue(self.buyer_products()['product']['enabled'])
        self.assertTrue(self.buyer_products()['second']['enabled'])
        self.assertNotIn('disabled', self.buyer_products())
        self.assertEqual(self.buyer_products()['sold']['stock'], 0)
        self.assertEqual(self.buyer_products()['reserved']['reserved'], 2)

    def test_admin_disable_while_suspended_stays_disabled(self):
        self.status('SUSPENDED')
        self.cmd(ADMIN, 'listing.moderate', id='product', enabled=False)
        with self.assertRaises(HTTPException):
            self.cmd(ADMIN, 'listing.moderate', id='product', enabled=True)
        self.status('ACTIVE')
        self.assertFalse(self.flags()['product'])
        self.assertFalse(self.buyer_products()['product']['enabled'])
        self.cmd(ADMIN, 'listing.moderate', id='product', enabled=True)
        self.assertTrue(self.buyer_products()['product']['enabled'])

    def test_repeated_suspend_restore_is_safe(self):
        before = self.flags()
        for status in ['SUSPENDED', 'SUSPENDED', 'ACTIVE', 'ACTIVE', 'DEACTIVATED', 'ACTIVE']:
            self.status(status)
        self.assertEqual(self.flags(), before)

    def test_suspended_seller_blocks_checkout_and_offer(self):
        self.status('SUSPENDED')
        with self.assertRaises(HTTPException):
            self.cmd(BUYER, 'checkout', address='ship', lines=[{'id':'line','revision':'CLR0001','price':'80'}])
        with self.assertRaises(HTTPException):
            self.cmd(BUYER, 'offer.create', id='product', price=70)
        self.assertEqual(self.u.one('products','product')['reserved_qty'], 0)
        self.assertEqual(self.u.rows('orders'), [])

    def test_admin_can_distinguish_individual_flag_from_account(self):
        self.status('SUSPENDED')
        products = {p['id']: p for p in state(self.u, ADMIN)['products']}
        self.assertTrue(products['product']['enabled'])
        self.assertFalse(products['disabled']['enabled'])
        self.assertEqual(next(a for a in state(self.u, ADMIN)['accounts'] if a['id']=='seller')['status'], 'SUSPENDED')

    def test_preexisting_disabled_listing_never_guessed_or_restored(self):
        self.u.put('products', 'product', listing_enabled=False)
        self.status('SUSPENDED')
        self.status('ACTIVE')
        self.assertFalse(self.flags()['product'])

    def test_same_model_different_seller(self):
        self.u.put('users', 'other', role='SELLER')
        self.u.data['products'].append(dict(self.u.one('products','product'), product_id='otherCopy', seller_id='other'))
        self.cmd(ADMIN, 'listing.moderate', id='second', enabled=False)
        self.status('SUSPENDED')
        self.assertTrue(self.buyer_products()['otherCopy']['enabled'])
        self.cmd(ADMIN, 'listing.moderate', id='product', enabled=False)
        self.status('ACTIVE')
        self.assertTrue(self.buyer_products()['otherCopy']['enabled'])
        self.assertFalse(self.flags()['second'])
        self.assertFalse(self.flags()['product'])

    def test_wishes_can_be_removed_but_not_added_during_restriction(self):
        self.cmd(BUYER, 'wishlist.set', id='second', saved=True)
        self.status('SUSPENDED')
        self.assertFalse(self.buyer_products()['second']['enabled'])
        self.cmd(BUYER, 'wishlist.set', id='second', saved=False)
        self.assertNotIn('second', self.buyer_products())
        for name in ['wishlist.set','wishlist.toggle']:
            with self.assertRaisesRegex(HTTPException, 'Listing unavailable'):
                self.cmd(BUYER,name,id='second',saved=True)

    def test_cart_and_direct_checkout(self):
        self.status('SUSPENDED')
        for name,args in [('cart.add',dict(id='product')),
                          ('cart.quantity',dict(id='line',revision='CLR0001',qty=5)),
                          ('checkout.direct',dict(id='product',address='ship',key='a'*32,qty=1,price=80))]:
            with self.assertRaisesRegex(HTTPException, 'Listing unavailable|Seller unavailable'):
                self.cmd(BUYER,name,**args)
        self.status('ACTIVE')
        for pid in ['reserved','sold','disabled']:
            with self.assertRaises(HTTPException):
                self.cmd(BUYER,'cart.add',id=pid)
