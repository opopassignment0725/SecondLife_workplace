"""Operator-only CLI to enable existing fixture accounts; never exposed as an API."""
import argparse
import getpass
from local_brain import settings
from app.database import build_engine
from app.repository import Repository, Unit, require
from app.security import encode_password, valid_password


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--email',required=True)
    args=parser.parse_args()
    password=getpass.getpass('New password (8-12 chars: letters, digits, !@#$%^&*()?): ')
    require(valid_password(password),'Invalid password')
    require(password==getpass.getpass('Confirm password: '),'Passwords do not match')
    engine=build_engine(settings())
    require(engine is not None,'Configure DATABASE_URL first')
    try:
        with engine.begin() as c:
            u=Unit(c,Repository().tables(c)); u.lock()
            rows=u.rows('users',email=args.email.strip().lower())
            require(len(rows)==1,'Account not found')
            u.put('users',rows[0]['user_id'],password_encoded=encode_password(password))
        print('Password updated. Existing tokens for this account are invalidated.')
    finally:
        engine.dispose()


if __name__=='__main__':
    try:
        main()
    except Exception as error:
        print('Password setup failed:', getattr(error, 'detail', None) or type(error).__name__)
        raise SystemExit(1) from None
