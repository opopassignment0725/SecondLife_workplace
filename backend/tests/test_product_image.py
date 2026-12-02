import copy
import unittest
from fastapi import HTTPException
from app.config import Settings
from app.product_image import image_url
from app.photo_upload import receipt
from app.services import command
from app.views import state
from test_business_api import MemoryUnit


class ProductImageTests(unittest.TestCase):
    def setUp(self):
        self.u = MemoryUnit()
        self.settings = Settings(_env_file=None, database_url='')
        self.product = self.u.one('products', 'PROD1001')
        self.seller = self.u.one('users', self.product['seller_id'])
        self.data = dict(id='PROD1001', modelId=self.product['model_id'], price=850,
                         minOfferPct=75, stock=self.product['on_hand_qty'], condition='Good',
                         desc='Original condition', enabled=self.product['listing_enabled'])

    def save(self, **changes):
        if changes.get('imageUrl') and isinstance(changes['imageUrl'],str):
            changes.setdefault('uploadToken',receipt(changes['imageUrl'].strip(),self.seller['user_id'],self.settings))
        command(self.u, self.seller, 'listing.save', dict(self.data, **changes), self.settings)

    def test_save_read_preserve_replace_and_reject_removal(self):
        self.save(imageUrl=' https://example.com/product.jpg ')
        self.assertEqual(self.u.one('products','PROD1001')['image_url'],'https://example.com/product.jpg')
        buyer=self.u.one('users','UID1001')
        self.assertEqual(next(p for p in state(self.u,buyer)['products'] if p['id']=='PROD1001')['imageUrl'],
                         'https://example.com/product.jpg')
        self.save()  # Older clients must not silently clear a photograph.
        self.assertEqual(self.u.one('products','PROD1001')['image_url'],'https://example.com/product.jpg')
        self.save(imageUrl='https://example.com/replacement.png')
        self.assertEqual(self.u.one('products','PROD1001')['image_url'],'https://example.com/replacement.png')
        with self.assertRaises(HTTPException): self.save(imageUrl=' ')
        self.assertEqual(self.u.one('products','PROD1001')['image_url'],'https://example.com/replacement.png')

    def test_create_listing_with_image(self):
        self.save(id=None,imageUrl='https://example.com/new.jpg')
        created=self.u.data['products'][-1]
        self.assertEqual(created['image_url'],'https://example.com/new.jpg')
        self.assertEqual(created['seller_id'],self.seller['user_id'])

    def test_invalid_links_do_not_change_listing(self):
        for url in ['http://example.com/p.jpg','javascript:alert(1)','data:image/png;base64,x',
                    'https://user:pass@example.com/p.jpg','https://example.com/a b.jpg',
                    'https://example.com/a\\b.jpg','https://example.com:444/a.jpg',
                    'https://example.com/p.jpg#x','https://','https://example.com/'+('x'*110),42]:
            with self.subTest(url=url):
                before=copy.deepcopy(self.u.data)
                with self.assertRaises(HTTPException): self.save(imageUrl=url)
                self.assertEqual(self.u.data,before)

    def test_other_seller_cannot_replace_image(self):
        other=dict(self.seller,user_id='UID9999')
        with self.assertRaises(HTTPException) as error:
            command(self.u,other,'listing.save',dict(self.data,imageUrl='https://example.com/new.jpg'),self.settings)
        self.assertEqual(error.exception.status_code,403)
        self.assertIsNone(self.u.one('products','PROD1001')['image_url'])

    def test_length_boundary_and_legacy_null(self):
        url='https://example.com/'+('x'*(120-len('https://example.com/')))
        self.assertEqual(image_url(url),url)
        self.assertIsNone(image_url(None))
        self.assertIsNone(image_url(''))

    def test_missing_photo_and_forged_receipt_rejected(self):
        for changes in [dict(), dict(id=None), dict(imageUrl='https://example.com/new.jpg',uploadToken='fake')]:
            before=copy.deepcopy(self.u.data)
            with self.assertRaises(HTTPException): self.save(**changes)
            self.assertEqual(self.u.data,before)

    def test_upload_receipt_is_bound_to_seller_and_url(self):
        for token in [receipt('https://example.com/new.jpg','UID9999',self.settings),
                      receipt('https://example.com/other.jpg',self.seller['user_id'],self.settings)]:
            with self.assertRaises(HTTPException):
                self.save(imageUrl='https://example.com/new.jpg',uploadToken=token)
