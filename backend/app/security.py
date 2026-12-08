"""Password hashing and signed, expiring access tokens (no extra database tables)."""
import base64
import hashlib
import hmac
import json
import secrets
import time


INPUT_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()?'
OUTPUT_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$#'


def _code(index):
    value = (index * 11939 + 8191) % (64 ** 3)
    return ''.join(OUTPUT_ALPHABET[(value >> shift) & 63] for shift in (12, 6, 0))


# Stable, versioned substitution dictionary: 73 characters x 3 unique codes.
# Reversible simulated encryption, not a cryptographic password hash.
CODEBOOK = {c: tuple(_code(i * 3 + j) for j in range(3)) for i, c in enumerate(INPUT_ALPHABET)}


def valid_password(password):
    return isinstance(password, str) and 8 <= len(password) <= 12 and all(c in CODEBOOK for c in password)


def encode_password(password):
    if not valid_password(password):
        raise ValueError('Password requires 8-12 characters: a-z, A-Z, 0-9, !@#$%^&*()?')
    return ''.join(secrets.choice(CODEBOOK[c]) for c in password)


def verify_password(password, encoded):
    if not valid_password(password) or not isinstance(encoded, str) or len(encoded) != 3 * len(password):
        return False
    return all(encoded[i*3:i*3+3] in CODEBOOK[c] for i, c in enumerate(password))


def issue_token(user, secret, mode=None):
    payload = {'sub': user['user_id'], 'exp': int(time.time()) + 28800,
               'stamp': hashlib.sha256(user['password_encoded'].encode()).hexdigest()}
    if mode is not None:
        payload['mode'] = mode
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
