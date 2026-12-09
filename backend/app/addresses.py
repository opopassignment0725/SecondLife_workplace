"""Private shared address book and independent delivery/dispatch defaults."""
import re
from app.repository import require, string
from app.region import seller_region


def extended(u):
    # MemoryUnit's legacy fixtures have no reflected table; newer tests supply columns.
    table = u.t['addresses']
    if table is None:
        return any('address_parts' in a for a in u.rows('addresses'))
    return 'address_parts' in table.c


def require_extended(u):
    require(extended(u), 'Address setup requires migration 006_address_preferences.sql', 503)


def member(actor):
    require(actor['role'] in ('BUYER', 'SELLER'), 'Member account required', 403)


def address_values(d):
    require(isinstance(d, dict), 'Invalid address')
    parts = d.get('parts')
    require(isinstance(parts, dict), 'Complete the structured address fields')
    clean = {k: string(parts.get(k, ''), n, True) for k, n in
             [('house', 60), ('building', 100), ('street', 120), ('area', 100),
              ('district', 80), ('city', 100), ('state', 40), ('postcode', 5)]}
    require(clean['house'] or clean['building'] or clean['street'] or clean['area'], 'Enter house, building, street or village details')
    region = seller_region(clean['city'] + ', ' + clean['state'])
    clean['city'], clean['state'] = region.rsplit(', ', 1)
    require(re.fullmatch(r'[0-9]{5}', clean['postcode']), 'Enter a five-digit postcode')
    phone = string(d.get('phone'), 30)
    require(re.fullmatch(r'(?:\+?60|0)1\d[- ]?\d{7,8}', re.sub(r'\s', '', phone)), 'Enter a valid Malaysian mobile number')
    full = ', '.join(x for x in [clean['house'], clean['building'], clean['street'], clean['area'],
                                  clean['district'], clean['postcode'] + ' ' + clean['city'], clean['state'], 'Malaysia'] if x)
    return dict(recipient_name=string(d.get('name'),120), phone=phone,
                full_address=string(full,255), address_label=string(d.get('label') or 'Address',40), address_parts=clean)


def own_address(u, uid, identity):
    require(isinstance(identity,str), 'Choose a saved address')
    rows = u.rows('addresses',user_id=uid,address_id=identity)
    require(bool(rows), 'Address not found',404)
    return rows[0]


def update_dispatch_region(u, uid, row):
    parts = row.get('address_parts')
    require(bool(parts), 'Edit this address and complete its city, state and postcode first')
    u.put('users', uid, region=seller_region(parts['city']+', '+parts['state']))


def set_default(u, uid, identity, field):
    row = own_address(u, uid, identity)
    if field == 'is_default_dispatch':
        update_dispatch_region(u, uid, row)
    for a in u.rows('addresses', user_id=uid):
        if a[field] and a['address_id'] != identity:
            u.put('addresses',a['address_id'],**{field:False})
    u.put('addresses',identity,**{field:True})


def save_address(u, uid, d, identity=None, shipping=False, auto_shipping=True):
    require_extended(u)
    values = address_values(d)
    existing = own_address(u, uid, identity) if identity else None
    if existing:
        u.put('addresses',identity,**values)
        if existing['is_default_dispatch']:
            update_dispatch_region(u, uid, dict(existing,**values))
    else:
        row = u.add('addresses',user_id=uid,is_default=False,is_default_dispatch=False,**values)
        identity = row['address_id']
    if shipping or (not existing and auto_shipping and not any(a['is_default'] for a in u.rows('addresses',user_id=uid))):
        set_default(u,uid,identity,'is_default')
    return identity


def address_command(u, actor, name, d):
    member(actor); require_extended(u)
    uid=actor['user_id']; identity=d.get('id')
    if name=='address.save':
        flag=d.get('isDefault',False)
        require(type(flag) is bool, 'Invalid default flag')
        return save_address(u,uid,d,identity,flag)
    if name=='address.default':
        set_default(u,uid,identity,'is_default')
    elif name=='address.dispatch':
        require(actor.get('stored_role',actor['role'])=='SELLER','Open seller access first',403)
        set_default(u,uid,identity,'is_default_dispatch')
    elif name=='address.delete':
        row=own_address(u,uid,identity)
        require(not row['is_default_dispatch'],'Choose another default dispatch address before removing this one',409)
        u.delete('addresses',identity)
        remaining=u.rows('addresses',user_id=uid)
        if row['is_default'] and remaining:
            set_default(u,uid,sorted(remaining,key=lambda a:a['address_id'])[0]['address_id'],'is_default')


def dispatch_snapshot(u, seller):
    if not extended(u): return None
    rows=u.rows('addresses',user_id=seller,is_default_dispatch=True)
    if not rows: return None  # Pre-migration sellers: no invented historical origin.
    a=rows[0]
    return dict(name=a['recipient_name'],phone=a['phone'],fullAddress=a['full_address'])
