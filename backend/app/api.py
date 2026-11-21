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
from app.security import hash_password, verify_password, issue_token, read_token
from app.services import command, maintenance
from app.views import state

router = APIRouter(prefix='/api')


class Credentials(BaseModel):
    model_config = ConfigDict(extra='forbid', hide_input_in_errors=True)
    email: str = Field(max_length=255)
    password: SecretStr


class Registration(Credentials):
    name: str = Field(min_length=2,max_length=120)
    role: str = 'BUYER'


class Command(BaseModel):
    model_config = ConfigDict(extra='forbid')
    data: dict = Field(default_factory=dict)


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
    except SQLAlchemyError:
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
    stamp = hashlib.sha256(user['password_hash'].encode()).hexdigest()
    require(hmac.compare_digest(stamp,payload.get('stamp','')), 'Session expired',401)
    require(user['account_status']=='ACTIVE','Account is restricted',403)
    return user


@router.post('/auth/register')
def register(body: Registration, request: Request):
    email=string(body.email,255).lower(); password=body.password.get_secret_value()
    require(re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',email), 'Invalid email')
    require(8<=len(password)<=128 and any(c.isdigit() for c in password),'Password requires 8-128 characters and a digit')
    require(body.role in ('BUYER','SELLER'),'Only buyer or seller self-registration is permitted')
    encoded=hash_password(password)
    with transaction(request.app) as u:
        require(not u.rows('users',email=email),'Email already registered',409)
        user=u.add('users',name=string(body.name,120),email=email,password_hash=encoded,role=body.role,
                   account_status='ACTIVE',created_at=utcnow(),review_count=0,is_trusted_seller=False)
        token=issue_token(user,request.app.state.settings.auth_secret.get_secret_value())
        return {'token':token,'actor':user['user_id'],'role':user['role']}


@router.post('/auth/login')
def login(body: Credentials, request: Request):
    require(len(body.password.get_secret_value())<=128,'Invalid credentials',401)
    with transaction(request.app) as u:
        rows=u.rows('users',email=body.email.strip().lower())
        # Hash a fixed dummy value as well for unknown and unusable fixture hashes.
        encoded=rows[0]['password_hash'] if rows and rows[0]['password_hash'].startswith('pbkdf2_sha256$') else request.app.state.dummy_hash
        valid=verify_password(body.password.get_secret_value(),encoded)
        require(bool(rows) and valid and encoded==rows[0]['password_hash'],'Invalid email or password',401)
        user=rows[0]; require(user['account_status']=='ACTIVE','Account is restricted',403)
        return {'token':issue_token(user,request.app.state.settings.auth_secret.get_secret_value()),'actor':user['user_id'],'role':user['role']}


@router.get('/state')
def get_state(request: Request):
    with transaction(request.app) as u:
        actor=authenticate(request,u)
        return state(u,actor)


@router.post('/commands/{name}')
def execute(name: str, body: Command, request: Request):
    with transaction(request.app) as u:
        actor=authenticate(request,u)
        result=command(u,actor,name,body.data,request.app.state.settings)
        # Return the authoritative state from the same transaction snapshot.
        return {'result':result,'state':state(u,u.one('users',actor['user_id']))}


def run_maintenance(app):
    with transaction(app) as u:
        maintenance(u)


def install(app, settings):
    app.state.settings=settings
    app.state.repository=Repository()
    app.state.dummy_hash=hash_password('unusable-dummy-password')
    app.include_router(router)
