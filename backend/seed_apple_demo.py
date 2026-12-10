"""Add clearly labelled demonstration sellers/listings; never overwrite existing data.
Run from backend with its existing virtual environment. Default is offline preview.
"""
import argparse
from decimal import Decimal
from pathlib import Path
import secrets
import string
import sys
from app.catalog import CATALOG, find_or_create_model, variant, listing_note
from app.config import Settings
from app.database import build_engine
from app.repository import Repository, Unit, utcnow
from app.security import encode_password

PREFIX = 'secondlife-demo-apple-'
NAMES = ['Mobile Hub','Tech World','Apple Corner','Digital Depot','Gadget Exchange','Device Studio','Urban Tech','Renewed Store','Smart Choice','Tech Outlet']
CONDITIONS = ['Good','Excellent','Like New','Fair','Good','Excellent']
BASE = {'Smartphones':2200,'Tablets':1600,'Laptops':3200,'Desktop Computers':3800,'Smartwatches':700,'Audio & Headphones':450,'Monitors':2500,'Accessories':180}


def plan():
    result=[]
    for i,m in enumerate(CATALOG['models']):
        storage=m['storage'] or ['']; colors=m['colors'] or ['']
        for j in range(6 if i<20 else 5):
            # Three separate sellers share the exact same base configuration.
            index=0 if j<3 else j-2
            spec=dict(model=m['id'],storage=storage[index%len(storage)],color=colors[index%len(colors)])
            variant(**{'model_id':spec['model'],'storage':spec['storage'],'color':spec['color']})
            base=BASE[m['category']]
            if 'pro' in m['id']: base=int(base*1.35)
            if 'max' in m['id'] or 'ultra' in m['id']: base=int(base*1.2)
            if m['category']=='Smartphones':
                for year, multiplier in [('18',1.6),('17',1.35),('16',1.0),('15',.8),('14',.65)]:
                    if m['id'].startswith('iphone-'+year): base=int(base*multiplier);break
            price=Decimal(max(25, round(base*[.87,1.0,1.12,.75,.95,1.08][j]/10)*10+9)).quantize(Decimal('.01'))
            result.append(dict(seller=(i+j)%len(NAMES),spec=spec,price=price,condition=CONDITIONS[j],stock=1+(i+j*3)%8,battery=[87,94,98,78,90,96][j] if m['category']=='Smartphones' else None))
    return result


def seed(u, rows, credentials):
    """Insert only missing records. Demo sellers use reserved .test email addresses."""
    sellers=[]; added_sellers=0
    for i,name in enumerate(NAMES):
        email=f'{PREFIX}{i+1:02d}@example.test'; display='[DEMO] '+name
        found=u.rows('users',email=email)
        if found:
            if len(found)!=1 or found[0]['name']!=display or found[0]['role']!='SELLER' or found[0]['account_status']!='ACTIVE':
                raise RuntimeError('Demo account conflict; no records changed.')
            seller=found[0]
        else:
            password=''.join(secrets.choice(string.ascii_letters+string.digits) for _ in range(12))
            seller=u.add('users',email=email,name=display,role='SELLER',account_status='ACTIVE',created_at=utcnow(),region='Kuala Lumpur, Kuala Lumpur',password_encoded=encode_password(password))
            credentials.append((email,password)); added_sellers+=1
        sellers.append(seller['user_id'])
    inserted=0; existing=0
    # Do not reset prices, stock, or visibility on subsequent runs.
    for r in rows:
        model=find_or_create_model(u,r['spec']); seller=sellers[r['seller']]
        if u.rows('products',seller_id=seller,model_id=model['model_id']): existing+=1; continue
        price=r['price']; u.add('products',seller_id=seller,model_id=model['model_id'],condition=r['condition'],price=price,minimum_offer_price=(price*Decimal('.8')).quantize(Decimal('.01')),on_hand_qty=r['stock'],reserved_qty=0,listing_enabled=True,appearance_note=listing_note('[DEMO] Fictional listing for assignment testing.',r['battery']),image_url=None,created_at=utcnow()); inserted+=1
    return added_sellers,inserted,existing


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--apply',action='store_true',help='Explicitly insert demonstration records into the configured database.');a=p.parse_args()
    rows=plan(); print(f'Plan: {len(CATALOG["models"])} models, {len(NAMES)} demo sellers, {len(rows)} demonstration listings. Prices are fictional.')
    if not a.apply: print('PREVIEW ONLY: no database access or changes.');return
    backend=Path(__file__).resolve().parent
    settings=Settings(_env_file=backend/'local/.env');engine=build_engine(settings)
    if engine is None: raise RuntimeError('Database is not configured; no changes made.')
    credentials=[]; repo=Repository(); credential_file=None
    try:
        with engine.begin() as conn:
            u=Unit(conn,repo.tables(conn));u.lock(); result=seed(u,rows,credentials)
            # Save new test credentials outside the repository. Never print them.
            if credentials:
                from datetime import datetime
                credential_file=backend.parent.parent/('SecondLife_Demo_Login_'+datetime.now().strftime('%Y%m%d_%H%M%S_%f')+'.txt')
                with credential_file.open('x',encoding='utf-8') as f:
                    f.write('Private test accounts only. Do not upload to GitHub.\n')
                    for email,password in credentials:f.write(email+' '+password+'\n')
    except BaseException:
        if credential_file: credential_file.unlink(missing_ok=True)
        raise
    finally: engine.dispose()
    print(f'DEMO SEED COMPLETE: {result[0]} sellers created; {result[1]} listings inserted; {result[2]} already present.')
    if credential_file: print('Private demo login file:',credential_file)
    print('Existing accounts, listings, historical orders and payment records were not updated or deleted.')

if __name__=='__main__':
    try: main()
    except Exception as exc:
        print('Demo seed failed; transaction rolled back if not committed. Error type:',type(exc).__name__,file=sys.stderr);sys.exit(1)
