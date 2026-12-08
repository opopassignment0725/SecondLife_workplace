import base64
import io
import unittest
from contextlib import contextmanager
from unittest.mock import patch, MagicMock
from urllib.error import URLError
from fastapi import HTTPException
from PIL import Image
from app.config import Settings
from app.photo_upload import prepare_photo, upload_photo, verify_receipt, MAX_ENCODED, NoRedirect


class PhotoUploadTests(unittest.TestCase):
    def setUp(self):
        self.settings = Settings(_env_file=None, database_url='',
            supabase_url='https://abcdefghijklmnopqrst.supabase.co', supabase_service_role_key='test-key')
        self.actor = {'role':'SELLER', 'user_id':'UID1002'}
        data=io.BytesIO()
        Image.new('RGB',(20,10),'red').save(data,format='PNG')
        self.content=base64.b64encode(data.getvalue()).decode()

    def test_valid_image_is_reencoded_as_jpeg_without_metadata(self):
        with Image.open(io.BytesIO(prepare_photo(self.content))) as photo:
            self.assertEqual(photo.format,'JPEG')
            self.assertEqual(photo.size,(20,10))
            self.assertFalse(photo.getexif())

    def test_invalid_or_oversize_files_rejected(self):
        for content in ['', 'bad base64!', base64.b64encode(b'<svg/>').decode(), 'A'*(MAX_ENCODED+1)]:
            with self.subTest(length=len(content)), self.assertRaises(HTTPException): prepare_photo(content)

    def test_storage_upload_returns_short_url_and_seller_receipt(self):
        response=MagicMock();response.__enter__.return_value.status=200
        with patch('app.photo_upload.build_opener') as opener:
            opener.return_value.open.return_value=response
            result=upload_photo(self.content,self.actor,self.settings)
            request=opener.return_value.open.call_args.args[0]
            self.assertEqual(request.get_method(),'POST')
            self.assertEqual(request.get_header('Content-type'),'image/jpeg')
            self.assertLessEqual(len(result['imageUrl']),120)
            verify_receipt(result['imageUrl'],self.actor['user_id'],result['uploadToken'],self.settings)

    def test_permissions_missing_config_and_storage_errors(self):
        with self.assertRaises(HTTPException) as error:
            upload_photo(self.content,dict(self.actor,role='BUYER'),self.settings)
        self.assertEqual(error.exception.status_code,403)
        with self.assertRaises(HTTPException) as error:
            upload_photo(self.content,self.actor,Settings(_env_file=None,database_url=''))
        self.assertEqual(error.exception.status_code,503)
        with patch('app.photo_upload.build_opener') as opener:
            opener.return_value.open.side_effect=URLError('private server detail')
            with self.assertRaises(HTTPException) as error: upload_photo(self.content,self.actor,self.settings)
            self.assertNotIn('private',error.exception.detail)

    def test_storage_redirect_does_not_forward_credentials(self):
        self.assertIsNone(NoRedirect().redirect_request(None,None,302,'',{},'https://other.example'))

    def test_endpoint_requires_active_seller_session(self):
        from fastapi import FastAPI
        from fastapi.testclient import TestClient
        from app.api import router
        from app.security import issue_token
        from test_business_api import MemoryUnit
        unit=MemoryUnit()
        app=FastAPI(); app.state.settings=self.settings; app.include_router(router)
        @contextmanager
        def transaction(_): yield unit
        with patch('app.api.transaction',transaction), TestClient(app) as client:
            response=client.post('/api/photos',json={'content':self.content})
            self.assertEqual(response.status_code,401)
            for role in ['BUYER','ADMIN','SELLER']:
                actor=next(u for u in unit.data['users'] if u['role']==role)
                headers={'Authorization':'Bearer '+issue_token(actor,self.settings.auth_secret.get_secret_value(),role)}
                with patch('app.photo_upload.build_opener') as opener:
                    opener.return_value.open.return_value.__enter__.return_value.status=200
                    response=client.post('/api/photos',json={'content':self.content},headers=headers)
                self.assertEqual(response.status_code,200 if role=='SELLER' else 403)
                if role=='SELLER':
                    actor['account_status']='SUSPENDED'
                    self.assertEqual(client.post('/api/photos',json={'content':self.content},headers=headers).status_code,403)
