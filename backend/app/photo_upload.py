"""Seller photos live in Supabase Storage; only URLs enter business tables."""
import base64
import binascii
import hashlib
import hmac
import io
import secrets
import warnings
from urllib.error import URLError
from urllib.request import Request, HTTPRedirectHandler, build_opener

from fastapi import HTTPException
from PIL import Image, ImageOps, UnidentifiedImageError
from app.product_image import image_url
from app.repository import require

MAX_BYTES = 2 * 1024 * 1024
MAX_ENCODED = 4 * ((MAX_BYTES + 2) // 3)
BUCKET = 'product-images'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def receipt(url, seller_id, settings):
    message = f'product-photo\n{seller_id}\n{url}'.encode()
    return hmac.new(settings.auth_secret.get_secret_value().encode(), message, hashlib.sha256).hexdigest()


def verify_receipt(url, seller_id, token, settings):
    require(isinstance(token, str) and hmac.compare_digest(receipt(url, seller_id, settings), token),
            'Upload a photo before saving this listing')


def prepare_photo(encoded):
    require(isinstance(encoded, str) and 0 < len(encoded) <= MAX_ENCODED,
            'Choose a photo up to 2 MB')
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        raise HTTPException(400, 'Invalid photo data') from None
    require(0 < len(raw) <= MAX_BYTES, 'Choose a photo up to 2 MB')
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as source:
                require(source.format in ('JPEG', 'PNG', 'WEBP'), 'Choose a JPG, PNG or WebP photo')
                require(source.width * source.height <= 20_000_000, 'Photo exceeds 20 megapixels')
                source.load()
                photo = ImageOps.exif_transpose(source).convert('RGB')
                photo.thumbnail((1600, 1600))
                output = io.BytesIO()
                photo.save(output, format='JPEG', quality=85)
                return output.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(400, 'Cannot read this photo. Choose a valid JPG, PNG or WebP file.') from None


def upload_photo(encoded, actor, settings):
    require(actor['role'] == 'SELLER', 'Only sellers can upload product photos', 403)
    require(bool(settings.supabase_url and settings.supabase_service_role_key.get_secret_value()),
            'Photo storage is not configured. Contact the administrator.', 503)
    photo = prepare_photo(encoded)
    # Random names prevent collisions and stale browser/CDN caches on replacement.
    path = f"{BUCKET}/{secrets.token_hex(16)}.jpg"
    url = image_url(f'{settings.supabase_url}/storage/v1/object/public/{path}')
    key = settings.supabase_service_role_key.get_secret_value()
    request = Request(f'{settings.supabase_url}/storage/v1/object/{path}', data=photo,
                      headers={'Authorization': f'Bearer {key}', 'apikey': key,
                               'Content-Type': 'image/jpeg', 'x-upsert': 'false'}, method='POST')
    try:
        with build_opener(NoRedirect()).open(request, timeout=20) as response:
            require(200 <= response.status < 300, 'Photo upload failed. Please retry.', 503)
    except (URLError, OSError):
        raise HTTPException(503, 'Photo upload failed. Check Storage configuration or try again.') from None
    return {'imageUrl': url, 'uploadToken': receipt(url, actor['user_id'], settings)}
