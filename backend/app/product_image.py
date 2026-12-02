"""Validate public HTTPS image references; never fetch remote URLs on the server."""
import re
from urllib.parse import urlsplit
from app.repository import require


def image_url(value):
    if value is None:
        return None
    require(isinstance(value, str), 'Image link must be text')
    value = value.strip()
    if not value:
        return None
    require(len(value) <= 120, 'Image link must be at most 120 characters')
    require(not re.search(r'[\s\\\x00-\x1f\x7f]', value), 'Invalid image link')
    try:
        parsed = urlsplit(value)
        valid = (parsed.scheme == 'https' and bool(parsed.hostname)
                 and parsed.username is None and parsed.password is None
                 and not parsed.fragment and parsed.port in (None, 443))
    except ValueError:
        valid = False
    require(valid, 'Use an HTTPS image link without credentials or a fragment')
    return value
