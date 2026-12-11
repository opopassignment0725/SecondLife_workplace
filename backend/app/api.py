from app.region import seller_region
"""Authenticated API boundary. Every business command commits as one transaction."""
import hashlib
import hmac
import logging
import re
from contextlib import contextmanager
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, ConfigDict, Field, SecretStr
from sqlalchemy.exc import SQLAlchemyError, IntegrityError
from app.repository import Repository, Unit, require, string, utcnow
from app.security import encode_password, valid_password, verify_password, issue_token, read_token
from app.services import command, maintenance, advance_tracking
from app.views import state
from app.addresses import extended, require_extended, save_address, own_address, set_default, address_values

router = APIRouter(prefix='/api')


class Credentials(BaseModel):
    model_config = ConfigDict(extra='forbid', hide_input_in_errors=True)
    email: str = Field(max_length=120)
    password: SecretStr


class Registration(Credentials):
    name: str = Field(min_length=2,max_length=120)
    role: str = 'BUYER'
    region: str | None = Field(default=None, max_length=120)
    address: dict | None = None


class SellingSetup(BaseModel):
    model_config = ConfigDict(extra='forbid')
    region: str | None = Field(default=None, max_length=120)
    addressId: str | None = None
    address: dict | None = None


class WorkspaceSwitch(BaseModel):
    model_config = ConfigDict(extra='forbid')
    mode: str
    includeState: bool = False


def session_actor(user, mode):
    """The stored role is a capability; the signed mode is the active workspace."""
    stored = user.get('stored_role', user['role'])
    allowed = {'BUYER': ('BUYER',), 'SELLER': ('BUYER', 'SELLER'), 'ADMIN': ('ADMIN',)}
    require(mode in allowed.get(stored, ()), 'Workspace access denied', 403)
    return dict(user, role=mode, stored_role=stored)


def session_reply(user, mode, request):
    actor = session_actor(user, mode)
    secret = request.app.state.settings.auth_secret.get_secret_value()
    return {'token': issue_token(user, secret, mode), 'actor': actor['user_id'], 'role': mode}


class Command(BaseModel):
    model_config = ConfigDict(extra='forbid')
    data: dict = Field(default_factory=dict)


class PhotoUpload(BaseModel):
    model_config = ConfigDict(extra='forbid', hide_input_in_errors=True)
    content: SecretStr


@router.post('/photos')
def upload_product_photo(body: PhotoUpload, request: Request):
    from app.photo_upload import upload_photo
    with transaction(request.app) as u:
        actor = dict(authenticate(request, u))
    # Do not hold a database transaction during the Storage network request.
    return upload_photo(body.content.get_secret_value(), actor, request.app.state.settings)


@contextmanager
def transaction(app):
    require(app.state.engine is not None, 'Database is not configured', 503)
    try:
        with app.state.engine.begin() as connection:
            unit = Unit(connection, app.state.repository.tables(connection))
            unit.lock()
            yield unit
    except IntegrityError:
        raise HTTPException(409, 'Conflicting or referenced record; refresh and retry.') from None
    except SQLAlchemyError as error:
        # Log identifiers only: SQL text, parameters and driver messages can
        # contain credentials or private account data.
        original = getattr(error, 'orig', None)
        diagnostic = getattr(original, 'diag', None)
        logging.getLogger(__name__).error(
            'Database failure: type=%s sqlstate=%s table=%s column=%s',
            type(error).__name__, getattr(original, 'sqlstate', None),
            getattr(diagnostic, 'table_name', None), getattr(diagnostic, 'column_name', None))
        raise HTTPException(503, 'Database operation failed. Check schema, supplementary migration and connectivity.') from None


def authenticate(request, u):
    authorization = request.headers.get('authorization','')
    require(authorization.startswith('Bearer '), 'Sign in required',401)
    try:
        payload = read_token(authorization[7:], request.app.state.settings.auth_secret.get_secret_value())
    except ValueError:
        raise HTTPException(401,'Session expired; sign in again.') from None
    rows = u.rows('users',user_id=payload['sub'])
    require(bool(rows), 'Invalid session',401)
    user = rows[0]
    stamp = hashlib.sha256(user['password_encoded'].encode()).hexdigest()
    require(hmac.compare_digest(stamp,payload.get('stamp','')), 'Session expired',401)
    require(user['account_status']=='ACTIVE','Account is restricted',403)
    # Old tokens have no mode. Default non-admins to BUYER; never grant
    # seller access merely because a previously buyer-only account was upgraded.
    mode = payload.get('mode', 'ADMIN' if user['role'] == 'ADMIN' else 'BUYER')
    return session_actor(user, mode)


class RegistrationEmail(BaseModel):
    model_config = ConfigDict(extra='forbid', hide_input_in_errors=True)
    email: str = Field(max_length=120)


@router.post('/auth/check-email')
def check_registration_email(body: RegistrationEmail, request: Request):
    """Preflight only: never creates or reserves an account."""
    email = string(body.email, 120).lower()
    require(re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email), 'Invalid email')
    with transaction(request.app) as u:
        require(not u.rows('users', email=email), 'Email already registered. Use another email or log in.', 409)
    return {'available': True}


@router.post('/auth/register')
def register(body: Registration, request: Request):
    email=string(body.email,120).lower(); password=body.password.get_secret_value()
    require(re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email), 'Invalid email')
    require(valid_password(password),'Password requires 8-12 characters: a-z, A-Z, 0-9, !@#$%^&*()?')
    require(body.role == 'BUYER' and body.region is None, 'Register as a buyer first, then start selling from Profile')
    encoded=encode_password(password)
    with transaction(request.app) as u:
        require(not u.rows('users',email=email),'Email already registered',409)
        if body.address is not None:
            require_extended(u)
            address_values(body.address)
        user=u.add('users',name=string(body.name,120),email=email,password_encoded=encoded,role='BUYER',
                   account_status='ACTIVE',created_at=utcnow(),region=None)
        if body.address is not None:
            save_address(u,user['user_id'],body.address,shipping=True)
        return session_reply(user, 'BUYER', request)


@router.post('/auth/login')
def login(body: Credentials, request: Request):
    require(valid_password(body.password.get_secret_value()),'Invalid credentials',401)
    with transaction(request.app) as u:
        rows=u.rows('users',email=body.email.strip().lower())
        # Unknown accounts use an unusable placeholder with the same stored length.
        encoded=rows[0]['password_encoded'] if rows else request.app.state.dummy_encoded
        valid=verify_password(body.password.get_secret_value(),encoded)
        require(bool(rows) and valid and encoded==rows[0]['password_encoded'],'Invalid email or password',401)
        user=rows[0]; require(user['account_status']=='ACTIVE','Account is restricted',403)
        return session_reply(user, 'ADMIN' if user['role'] == 'ADMIN' else 'BUYER', request)


@router.post('/auth/start-selling')
def start_selling(body: SellingSetup, request: Request):
    with transaction(request.app) as u:
        actor = authenticate(request, u)
        require(actor['stored_role'] == 'BUYER', 'Only a buyer-only account can start selling', 403)
        if extended(u):
            require((body.addressId is not None) != (body.address is not None), 'Choose an existing address or add a new dispatch address')
            uid=actor['user_id']
            identity=body.addressId if body.addressId is not None else save_address(u,uid,body.address,auto_shipping=False)
            own_address(u,uid,identity)
            set_default(u,uid,identity,'is_default_dispatch')
            u.put('users',uid,role='SELLER')
        else:
            # Old fixture / legacy clients retain their previous behavior until migration.
            require(body.addressId is None and body.address is None, 'Address setup requires migration 006_address_preferences.sql',503)
            region = seller_region(body.region)
            u.put('users', actor['user_id'], role='SELLER', region=region)
        return session_reply(u.one('users', actor['user_id']), 'SELLER', request)


@router.post('/auth/switch-workspace')
def switch_workspace(body: WorkspaceSwitch, request: Request):
    with transaction(request.app) as u:
        actor = authenticate(request, u)
        # authenticate has already loaded the user under the transaction lock.
        reply = session_reply(actor, body.mode, request)
        if body.includeState:
            reply['state'] = state(u, session_actor(actor, body.mode))
        return reply


@router.get('/state')
def get_state(request: Request):
    with transaction(request.app) as u:
        actor=authenticate(request,u)
        advance_tracking(u, actor)
        return state(u,actor)


@router.post('/commands/{name}')
def execute(name: str, body: Command, request: Request):
    with transaction(request.app) as u:
        actor=authenticate(request,u)
        result=command(u,actor,name,body.data,request.app.state.settings)
        if name == 'wishlist.set':
            return {'result': result}
        # Return the authoritative state from the same transaction snapshot.
        return {'result':result,'state':state(u,session_actor(u.one('users',actor['user_id']), actor['role']))}


def run_maintenance(app):
    with transaction(app) as u:
        maintenance(u)


def install(app, settings):
    app.state.settings=settings
    app.state.repository=Repository()
    app.state.dummy_encoded='a'*24
    app.include_router(router)
