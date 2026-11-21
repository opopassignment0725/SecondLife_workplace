"""Password hashing and signed, expiring access tokens (no extra database tables)."""
import base64
import hashlib
import hmac
import json
import secrets
import time


def hash_password(password):
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 600000).hex()
    return f'pbkdf2_sha256$600000${salt}${digest}'


def verify_password(password, encoded):
    try:
        algorithm, rounds, salt, expected = encoded.split('$')
        if algorithm != 'pbkdf2_sha256' or int(rounds) != 600000:
            return False
        actual = hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), int(rounds)).hex()
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError):
        return False


def issue_token(user, secret):
    payload = {'sub': user['user_id'], 'exp': int(time.time()) + 28800,
               'stamp': hashlib.sha256(user['password_hash'].encode()).hexdigest()}
    body = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip('=')
    signature = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
    return body + '.' + signature


def read_token(token, secret):
    try:
        body, signature = token.split('.')
        expected = hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            raise ValueError()
        payload = json.loads(base64.urlsafe_b64decode(body + '=' * (-len(body) % 4)))
        if payload['exp'] <= time.time() or not isinstance(payload['sub'], str):
            raise ValueError()
        return payload
    except (ValueError, KeyError, TypeError):
        raise ValueError('Invalid or expired access token') from None
