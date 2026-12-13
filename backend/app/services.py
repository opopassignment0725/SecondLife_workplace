from app.region import seller_region
"""M1-M8 transactional operations against the authoritative 19-table schema."""
import json
import re
import random
from datetime import timedelta
from decimal import Decimal
from sqlalchemy import select
from app.repository import require, fail, string, integer, money, utcnow
from app.views import resolution, approved_payouts, payout_limit, ms
from app.addresses import extended, address_command, dispatch_snapshot
from app.shipping import COURIERS, deadlines, eta_note, parse_eta, delivery_stage_ranges, STAGE_KEYS, valid_stage_ranges
from app.catalog import CONDITIONS, find_or_create_model, ensure_categories, listing_note, parse_variant, CATALOG


def role(actor, expected):
    require(actor['role'] == expected, f'{expected} access required', 403)


def owned(u, table, identity, actor, key):
    row = u.one(table, identity, lock=True)
    require(row[key] == actor['user_id'], 'Access denied', 403)
    return row


def cancel(u, order, reason):
    if order['order_status'] == 'CANCELLED':
        return
    require(order['order_status'] == 'PENDING', 'Only unpaid orders can be cancelled', 409)
    for item in sorted(u.rows('orderitems', order_id=order['order_id']), key=lambda x: x['product_id']):
        p = u.one('products', item['product_id'], lock=True)
        require(p['reserved_qty'] >= item['quantity'], 'Reservation integrity error', 409)
        u.stock(p, reserved_qty=p['reserved_qty'] - item['quantity'])
    buyer_carts = {c['cart_id'] for c in u.rows('cart', user_id=order['buyer_id'])}
    for item in u.rows('orderitems', order_id=order['order_id']):
        for line in u.rows('cartitems', product_id=item['product_id']):
            if line['cart_id'] in buyer_carts and line['line_revision']==item['source_cart_line_revision']:
                u.put('cartitems', line['cart_item_id'], line_revision=u.identifier('revision'))
    u.put('orders', order['order_id'], order_status='CANCELLED', cancellation_reason=reason)
    for recipient in (order['buyer_id'], order['seller_id']):
        u.notify(recipient, 'ORDER_CANCELLED:' + order['order_id'], 'Order cancelled: ' + reason)


def event(u, delivery, kind, source, now):
    u.add('trackingevents', delivery_id=delivery['delivery_id'], event_type=kind, event_time=now, remarks='DELIVERED (SYSTEM)' if kind=='DELIVERED' and source=='SYSTEM' else kind)


def maintenance(u):
    now = utcnow()
    for o in u.rows('orders', order_status='PENDING'):
        if o['expires_at'] <= now:
            cancel(u, u.one('orders', o['order_id'], lock=True), 'PAYMENT_TIMEOUT')
    for o in u.rows('offers'):
        if o['offer_status'] in ('PENDING', 'ACCEPTED') and o['expires_at'] <= now and not u.rows('offerredemptions', offer_id=o['offer_id']):
            u.put('offers', o['offer_id'], offer_status='EXPIRED')
            seller = u.one('products', o['product_id'])['seller_id']
            for recipient in (o['buyer_id'], seller):
                u.notify(recipient, 'OFFER_EXPIRED:' + o['offer_id'], 'Offer expired.')
    advance_tracking(u, now=now)


def advance_tracking(u, actor=None, now=None):
    """Advance persisted shipment deadlines, even if the worker is disabled.

    Called under the same shared transaction lock as other business commands.
    Request-driven work is limited to the requesting account's paid orders.
    """
    now = now or utcnow()
    criteria = {} if actor is None or actor['role']=='ADMIN' else {('buyer_id' if actor['role']=='BUYER' else 'seller_id'): actor['user_id']}
    paid_orders = {o['order_id']:o for o in u.rows('orders',order_status='PAID',**criteria)}
    if not paid_orders:
        return
    candidates = u.rows('deliveries',delivery_status='SHIPPED') + u.rows('deliveries',delivery_status='IN_TRANSIT')
    for d in candidates:
        did = d['delivery_id']
        order = paid_orders.get(d['order_id'])
        if order is None:
            continue
        if order['order_status'] != 'PAID':
            continue
        events = {e['event_type']:e for e in u.rows('trackingevents', delivery_id=did)}
        ship = events.get('SHIPPED', {})
        eta = parse_eta(ship.get('remarks'))
        deadline = d.get('next_auto_advance_at')
        if d['delivery_status'] == 'SHIPPED':
            # Old orders have no ETA marker. Honour the old saved stage deadline.
            if deadline is None:
                deadline = ship.get('event_time') or now
            if deadline > now:
                continue
            due = eta if eta and eta > deadline else deadline + timedelta(seconds=60)
            u.put('deliveries', did, delivery_status='IN_TRANSIT', next_auto_advance_at=due)
            if 'IN_TRANSIT' not in events:
                event(u, d, 'IN_TRANSIT', 'SYSTEM', deadline)
                u.notify(order['buyer_id'], 'IN_TRANSIT:' + did, 'Your parcel for ' + order['order_id'] + ' is in transit.')
            deadline = due
        else:
            transit = events.get('IN_TRANSIT', {}).get('event_time')
            if eta and (not transit or eta > transit):
                if deadline != eta:
                    deadline = eta
                    u.put('deliveries', did, next_auto_advance_at=deadline)
            elif deadline is None or (transit and deadline <= transit):
                # Repair legacy stuck orders deterministically, not on every refresh.
                deadline = (transit or ship.get('event_time') or now) + timedelta(seconds=60)
                u.put('deliveries', did, next_auto_advance_at=deadline)
        if deadline <= now:
            u.put('deliveries', did, delivery_status='DELIVERED', next_auto_advance_at=deadline)
            if 'DELIVERED' not in events:
                event(u, d, 'DELIVERED', 'SYSTEM', deadline)
                for recipient in (order['buyer_id'], order['seller_id']):
                    u.notify(recipient, 'DELIVERED:' + did, 'Parcel for ' + order['order_id'] + ' delivered. Buyer can now confirm receipt.')


def checkout(u, actor, data):
    role(actor, 'BUYER')
    lines = data.get('lines')
    require(isinstance(lines, list) and 0 < len(lines) <= 100, 'Select 1-100 cart lines')
    require(all(isinstance(l, dict) for l in lines), 'Invalid cart lines')
    require(all(isinstance(l.get('id'), str) for l in lines), 'Invalid cart line IDs')
    require(len({l.get('id') for l in lines}) == len(lines), 'Duplicate cart lines')
    require(all(isinstance(l.get('revision'), str) and re.fullmatch(r'CLR[0-9]{4}', l['revision']) for l in lines), 'Invalid cart revision')
    require(len({l['revision'] for l in lines}) == len(lines), 'Duplicate cart revisions')
    prior_items = []
    for expected in lines:
        matches = u.rows('orderitems', source_cart_line_revision=expected.get('revision'))
        if matches:
            prior = matches[0]; order = u.one('orders', prior['order_id'])
            require(order['buyer_id'] == actor['user_id'], 'Cart access denied', 403)
            require(order['order_status'] != 'CANCELLED', 'Order cancelled. Refresh price in your cart before checking out again.', 409)
            if 'qty' in expected:
                require(integer(expected['qty'], 1) == prior['quantity'], 'An order already exists for this cart revision; pay or cancel it first.', 409)
            prior_items.append(prior)
    if prior_items:
        require(len(prior_items) == len(lines), 'Some revisions already checked out; refresh your cart', 409)
        return {'ok': True, 'orders': list(dict.fromkeys(i['order_id'] for i in prior_items))}
    address = owned(u, 'addresses', data.get('address'), actor, 'user_id')
    buyer_cart = u.rows('cart', user_id=actor['user_id'])
    require(bool(buyer_cart), 'Cart is empty')
    groups = {}
    for expected in sorted(lines, key=lambda x: str(x.get('id'))):
        line = u.one('cartitems', expected.get('id'), lock=True)
        require(line['cart_id'] == buyer_cart[0]['cart_id'], 'Cart access denied', 403)
        require(line['item_status'] in ('ACTIVE','SAVED_FOR_LATER') and line['line_revision'] == expected.get('revision'), 'Cart changed; refresh before checkout', 409)
        p = u.one('products', line['product_id'], lock=True)
        seller = u.one('users', p['seller_id'])
        require(p['seller_id'] != actor['user_id'] and seller['account_status'] == 'ACTIVE', 'Seller is unavailable')
        qty = integer(expected.get('qty', line['quantity']), 1, line['quantity'])
        require(p['listing_enabled'] and p['on_hand_qty'] - p['reserved_qty'] >= qty, 'Insufficient stock', 409)
        price = p['price']; offer = None
        if expected.get('offerId'):
            offer = owned(u, 'offers', expected['offerId'], actor, 'buyer_id')
            require(offer['product_id'] == p['product_id'] and offer['offer_status'] == 'ACCEPTED'
                    and offer['expires_at'] > utcnow() and not u.rows('offerredemptions', offer_id=offer['offer_id']), 'Offer is no longer eligible', 409)
            require(Decimal('.01') <= offer['offer_price'] <= p['price'], 'Accepted offer is higher than the current selling price; choose the regular price explicitly', 409)
            price = offer['offer_price']
        require(price == money(expected.get('price')), 'Price changed; refresh before checkout', 409)
        groups.setdefault(p['seller_id'], []).append((line, p, price, offer, qty))
    return create_orders(u, actor, address, groups)


def create_orders(u, actor, address, groups, direct_ref=None):
    now = utcnow(); created = []
    for seller, items in groups.items():
        snapshots = dict(recipient_name_snapshot=address['recipient_name'], phone_snapshot=address['phone'], shipping_address_snapshot=address['full_address'])
        if extended(u):
            snapshots['dispatch_address_snapshot'] = dispatch_snapshot(u,seller)
        o = u.add('orders', buyer_id=actor['user_id'], seller_id=seller, order_status='PENDING',
                  created_at=now, expires_at=now + timedelta(seconds=float(u.setting('payment_timeout_seconds'))), **snapshots)
        total = Decimal(0)
        for line, p, price, offer, qty in items:
            item = u.add('orderitems', order_id=o['order_id'], product_id=p['product_id'], quantity=qty, unit_price_snapshot=price,
                         product_title_snapshot=u.one('productmodels', p['model_id'])['model_name'], product_condition_snapshot=p['condition'],
                         source_cart_line_revision=line['line_revision'])
            if offer:
                u.add('offerredemptions', order_item_id=item['order_item_id'], offer_id=offer['offer_id'])
            u.stock(p, reserved_qty=p['reserved_qty'] + qty)
            total += price * qty
        values = {'transaction_ref':direct_ref} if direct_ref else {}
        u.add('payments', order_id=o['order_id'], amount=money(total, Decimal('.01')), payment_method='SIMULATED', payment_status='PENDING', refund_amount=0, **values)
        created.append(o['order_id'])
    return {'ok': True, 'orders': created}



def direct_checkout(u, actor, data):
    """Buy directly without creating or editing a cart item."""
    role(actor, 'BUYER')
    key = data.get('key')
    require(isinstance(key,str) and re.fullmatch(r'[a-f0-9]{32}',key), 'Invalid checkout request key')
    ref = 'SIM:DIRECT:' + key
    qty = integer(data.get('qty'),1)
    price = money(data.get('price'),Decimal('.01'))
    prior = u.rows('payments', transaction_ref=ref)
    if prior:
        order=u.one('orders',prior[0]['order_id'])
        require(order['buyer_id']==actor['user_id'],'Access denied',403)
        items=u.rows('orderitems',order_id=order['order_id'])
        require(order['order_status']!='CANCELLED' and len(items)==1 and items[0]['product_id']==data.get('id') and items[0]['quantity']==qty and items[0]['unit_price_snapshot']==price,'Checkout changed; start a new purchase',409)
        return {'ok':True,'orders':[order['order_id']]}
    address=owned(u,'addresses',data.get('address'),actor,'user_id')
    p=u.one('products',data.get('id'),lock=True)
    require(p['seller_id']!=actor['user_id'] and u.one('users',p['seller_id'])['account_status']=='ACTIVE','Seller unavailable',403)
    require(p['listing_enabled'] and p['on_hand_qty']-p['reserved_qty']>=qty,'Insufficient stock',409)
    require(price==p['price'],'Price changed; refresh before checkout',409)
    # Consume a fresh sequence value; no cart row owns this revision.
    line={'line_revision':u.identifier('revision')}
    return create_orders(u,actor,address,{p['seller_id']:[(line,p,price,None,qty)]},direct_ref=ref)


def payment(u, actor, data, settings):
    role(actor, 'BUYER')
    require(settings.enable_simulated_payments, 'Simulated payments are disabled', 403)
    o = owned(u, 'orders', data.get('id'), actor, 'buyer_id')
    if o['order_status'] in ('PAID', 'COMPLETED'):
        return dict(ok=True, removed=0, kept=0, alreadyPaid=True)
    require(o['order_status'] == 'PENDING' and o['expires_at'] > utcnow(), 'Order is no longer payable', 409)
    p = u.rows('payments', order_id=o['order_id'])[0]
    items = u.rows('orderitems', order_id=o['order_id'])
    require(p['amount'] == sum(i['quantity'] * i['unit_price_snapshot'] for i in items), 'Payment amount mismatch', 409)
    if data.get('success') is not True:
        u.put('payments', p['payment_id'], payment_status='FAILED')
        return dict(ok=False, removed=0, kept=0, reason='Simulated payment declined; retry before the deadline.')
    now = utcnow(); removed = kept = removed_units = remaining_units = changed_lines = 0
    buyer_carts = {c['cart_id'] for c in u.rows('cart', user_id=actor['user_id'])}
    direct_purchase = str(p.get('transaction_ref') or '').startswith('SIM:DIRECT:')
    for item in sorted(items, key=lambda i: i['product_id']):
        product = u.one('products', item['product_id'], lock=True)
        require(product['reserved_qty'] >= item['quantity'], 'Reservation integrity error', 409)
        u.stock(product, on_hand_qty=product['on_hand_qty']-item['quantity'], reserved_qty=product['reserved_qty']-item['quantity'])
        for c in ([] if direct_purchase else u.rows('cartitems', product_id=item['product_id'])):
            if c['cart_id'] in buyer_carts:
                if c['line_revision'] == item['source_cart_line_revision']:
                    remaining = c['quantity'] - item['quantity']
                    require(remaining >= 0, 'Cart quantity integrity error', 409)
                    removed_units += item['quantity']
                    if remaining:
                        remaining_units += remaining
                        u.put('cartitems', c['cart_item_id'], quantity=remaining, line_revision=u.identifier('revision'))
                        kept += 1
                    else:
                        u.delete('cartitems', c['cart_item_id']); removed += 1
                else:
                    kept += 1
                    changed_lines += 1
    u.put('payments', p['payment_id'], payment_status='SUCCESS', paid_at=now, transaction_ref=p.get('transaction_ref') if str(p.get('transaction_ref') or '').startswith('SIM:DIRECT:') else 'SIM:' + p['payment_id'])
    u.put('orders', o['order_id'], order_status='PAID')
    for recipient in (o['buyer_id'], o['seller_id']):
        u.notify(recipient, 'ORDER_PAID:' + o['order_id'], f"Buyer paid RM {p['amount']:,.2f} for {o['order_id']}")
    return dict(ok=True, removed=removed, kept=kept, removedUnits=removed_units, remainingUnits=remaining_units, changedLines=changed_lines, directPurchase=direct_purchase)


def require_wishlist_listing(u, product):
    # Keep existing wishes removable even when a seller is restricted.
    require(product['listing_enabled'] and u.one('users', product['seller_id'])['account_status'] == 'ACTIVE',
            'Listing unavailable', 409)


def command(u, actor, name, d, settings):
    for key in ('id', 'address', 'orderId', 'subjectId', 'modelId', 'caseType', 'old'):
        if key in d and d[key] is not None:
            require(isinstance(d[key], str), 'Invalid text field: ' + key)
    uid = actor['user_id']; now = utcnow()
    if name == 'checkout':
        return checkout(u, actor, d)
    if name == 'checkout.direct':
        return direct_checkout(u, actor, d)
    if name == 'payment':
        return payment(u, actor, d, settings)
    if name == 'profile':
        email = string(d.get('email'), 120).lower()
        require(re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email), 'Invalid email')
        region = actor.get('region') if extended(u) else (seller_region(d.get('region')) if actor['role'] == 'SELLER' else actor.get('region'))
        u.put('users', uid, name=string(d.get('name'), 120), email=email, region=region)
    elif name == 'deactivate':
        require(not any(uid in (o['buyer_id'], o['seller_id']) and o['order_status'] in ('PENDING', 'PAID') for o in u.rows('orders')), 'Active orders prevent deactivation', 409)
        u.put('users', uid, account_status='DEACTIVATED')
    elif name in ('address.save', 'address.default', 'address.delete','address.dispatch') and extended(u):
        address_id=address_command(u,actor,name,d)
        if name == 'address.save':
            return {'ok':True, 'addressId':address_id}
    elif name in ('address.save', 'address.default', 'address.delete'):
        role(actor, 'BUYER'); identity = d.get('id')
        existing = next((a for a in u.rows('addresses', user_id=uid) if a['address_id'] == identity), None)
        if name != 'address.save' or (identity and re.fullmatch(r'ADD\d{4}', identity)):
            require(existing is not None, 'Address not found', 404)
        if name == 'address.delete':
            u.delete('addresses', identity)
        else:
            default = True if name == 'address.default' else d.get('isDefault', False)
            require(type(default) is bool, 'Invalid default flag')
            if default:
                for a in u.rows('addresses', user_id=uid):
                    if a['is_default']: u.put('addresses', a['address_id'], is_default=False)
            values = dict(is_default=default)
            if name == 'address.save':
                values.update(recipient_name=string(d.get('name'),120), phone=string(d.get('phone'),30),
                              full_address=string(d.get('fullAddress'),120))
            if existing: u.put('addresses', identity, **values)
            else: u.add('addresses', user_id=uid, **values)
    elif name in ('notice.read', 'notice.all'):
        for n in u.rows('notifications', recipient_id=uid):
            if name == 'notice.all' or n['notification_id'] == d.get('id'): u.put('notifications', n['notification_id'], read_at=now)
    # SL_WISHLIST_DISCOUNT_V1
    elif name == 'wishlist.set':
        role(actor, 'BUYER'); pid=d.get('id'); product=u.one('products',pid)
        wanted=d.get('saved'); require(type(wanted) is bool,'Invalid wishlist state')
        rows=u.rows('wishlist',user_id=uid,product_id=pid)
        if wanted and not rows:
            require_wishlist_listing(u, product)
            u.add('wishlist',user_id=uid,product_id=pid,note='',created_at=now)
        elif not wanted and rows: u.delete('wishlist',rows[0]['wishlist_id'])
        return {'ok':True,'saved':wanted,'note':(rows[0]['note'] or '') if wanted and rows else ''}
    elif name in ('wishlist.toggle', 'wishlist.note'):
        role(actor, 'BUYER'); pid = d.get('id'); product = u.one('products', pid)
        rows = u.rows('wishlist', user_id=uid, product_id=pid)
        if name == 'wishlist.note':
            require(bool(rows), 'Wishlist entry not found',404)
            u.put('wishlist', rows[0]['wishlist_id'], note=string(d.get('note'),120,True))
        elif rows: u.delete('wishlist', rows[0]['wishlist_id'])
        else:
            require_wishlist_listing(u, product)
            u.add('wishlist', user_id=uid, product_id=pid, note='', created_at=now)
    elif name == 'cart.quantities':
        role(actor, 'BUYER')
        edits = d.get('lines')
        require(isinstance(edits, list) and 0 < len(edits) <= 100 and all(isinstance(e, dict) and isinstance(e.get('id'), str) for e in edits), 'Invalid quantity changes')
        require(len({e['id'] for e in edits}) == len(edits), 'Duplicate quantity changes')
        # One API transaction and one authoritative state response for the batch.
        for edit in sorted(edits, key=lambda e: e['id']):
            command(u, actor, 'cart.quantity', edit, settings)
    elif name.startswith('cart.'):
        role(actor, 'BUYER'); carts = u.rows('cart', user_id=uid)
        cart = carts[0] if carts else u.add('cart', user_id=uid)
        if name == 'cart.add':
            p = u.one('products', d.get('id'),lock=True)
            require(p['seller_id'] != uid, 'You cannot buy your own listing', 403)
            require(p['listing_enabled'] and u.one('users',p['seller_id'])['account_status']=='ACTIVE', 'Listing unavailable')
            qty = integer(d.get('qty',1),1)
            rows = u.rows('cartitems', cart_id=cart['cart_id'],product_id=p['product_id'])
            qty += rows[0]['quantity'] if rows else 0
            require(p['on_hand_qty']-p['reserved_qty'] >= qty, 'Insufficient available stock')
            values = dict(quantity=qty,item_status='ACTIVE',line_revision=u.identifier('revision'))
            if rows: u.put('cartitems',rows[0]['cart_item_id'],**values)
            else: u.add('cartitems',cart_id=cart['cart_id'],product_id=p['product_id'],**values)
        else:
            line = u.one('cartitems',d.get('id'),lock=True)
            require(line['cart_id']==cart['cart_id'], 'Cart access denied',403)
            require(line['line_revision']==d.get('revision'), 'Cart changed; refresh and retry',409)
            if name == 'cart.delete': u.delete('cartitems',line['cart_item_id'])
            else:
                values = dict(line_revision=u.identifier('revision'))
                if name == 'cart.quantity':
                    qty = integer(d.get('qty'), 1)
                    # Allow reductions even if a listing has become unavailable.
                    if qty > line['quantity']:
                        p = u.one('products', line['product_id'], lock=True)
                        require(p['listing_enabled'] and u.one('users', p['seller_id'])['account_status'] == 'ACTIVE', 'Listing unavailable', 409)
                        require(qty <= p['on_hand_qty'] - p['reserved_qty'], 'Insufficient available stock', 409)
                    if qty == line['quantity']:
                        return {'ok': True}
                    values['quantity'] = qty
                elif name == 'cart.move':
                    require(d.get('status') in ('ACTIVE','SAVED_FOR_LATER'),'Invalid cart status')
                    values['item_status']=d['status']
                elif name != 'cart.refresh': fail('Unknown cart operation')
                u.put('cartitems',line['cart_item_id'],**values)
    elif name == 'offer.create':
        role(actor,'BUYER'); p=u.one('products',d.get('id'),lock=True); price=money(d.get('price'),Decimal('.01'))
        require(p['seller_id'] != uid, 'You cannot make an offer on your own listing', 403)
        require(p['listing_enabled'] and p['on_hand_qty']>p['reserved_qty'] and u.one('users',p['seller_id'])['account_status']=='ACTIVE','Listing unavailable')
        require(Decimal('.01') <= price <= p['price'],'Offer must be positive and no higher than the current selling price')  # SL_OFFER_ONE_CENT_V1
        offer=u.add('offers',product_id=p['product_id'],buyer_id=uid,offer_price=price,offer_status='PENDING',created_at=now,
                    expires_at=now+timedelta(seconds=float(u.setting('offer_expiration_seconds'))))
        u.notify(p['seller_id'],'OFFER_CREATED:'+offer['offer_id'],'New offer received.')
    elif name in ('offer.withdraw','offer.decide'):
        o=u.one('offers',d.get('id'),lock=True)
        require(o['expires_at']>now and not u.rows('offerredemptions',offer_id=o['offer_id']),'Offer is expired or already used',409)
        if name=='offer.withdraw':
            role(actor,'BUYER')
            require(o['buyer_id']==uid,'Access denied',403)
            require(o['offer_status'] in ('PENDING','ACCEPTED'),'Cannot withdraw this offer',409); status='WITHDRAWN'
        else:
            role(actor,'SELLER'); require(u.one('products',o['product_id'])['seller_id']==uid and o['buyer_id']!=uid,'Access denied',403)
            require(o['offer_status']=='PENDING','Offer already decided',409)
            require(type(d.get('accept')) is bool,'Invalid decision'); status='ACCEPTED' if d['accept'] else 'REJECTED'
            if d['accept']:
                p=u.one('products',o['product_id'],lock=True)
                require(Decimal('.01') <= o['offer_price'] <= p['price'],'Offer is above the current selling price',409)
        u.put('offers',o['offer_id'],offer_status=status,decided_at=now)
        u.notify(u.one('products',o['product_id'])['seller_id'] if status == 'WITHDRAWN' else o['buyer_id'],'OFFER_'+status+':'+o['offer_id'],'Offer '+o['offer_id']+' '+status.lower())
    elif name == 'order.cancel':
        role(actor,'BUYER'); cancel(u,owned(u,'orders',d.get('id'),actor,'buyer_id'),'BUYER_CANCELLED')
    # SL_DISCOUNT_ADMIN_DELIVERY_V1
    elif name == 'delivery.admin.advance':
        role(actor, 'ADMIN')
        o=u.one('orders',d.get('id'),lock=True)
        require(o['order_status']=='PAID','Only paid orders can advance delivery',409)
        rows=u.rows('deliveries',order_id=o['order_id'])
        require(len(rows)==1,'Shipment must first be registered and shipped by the seller',409)
        delivery=u.one('deliveries',rows[0]['delivery_id'],lock=True)
        did=delivery['delivery_id']; current=delivery['delivery_status']
        require(delivery.get('tracking_number')=='SL-DEMO-'+o['order_id'],'Only simulated shipments may be advanced',403)
        require(current in ('SHIPPED','IN_TRANSIT') and d.get('expected')==current,'Delivery changed; refresh before advancing',409)
        events={r['event_type']:r for r in u.rows('trackingevents',delivery_id=did)}
        ship=events.get('SHIPPED')
        require(ship is not None and ship['event_time']<=now,'Shipment history is unavailable',409)
        target='IN_TRANSIT' if current=='SHIPPED' else 'DELIVERED'
        require(target not in events,'Tracking event already exists; refresh',409)
        if current=='IN_TRANSIT':
            transit=events.get('IN_TRANSIT')
            require(transit is not None and ship['event_time']<=transit['event_time']<=now,'Invalid tracking chronology',409)
        # Preserve sequence; do not allow automatic ETA reconciliation to restore the old deadline.
        if target=='IN_TRANSIT':
            old_eta=parse_eta(ship.get('remarks'))
            due=min(now+timedelta(seconds=60),old_eta) if old_eta and old_eta>now else now+timedelta(seconds=1)
        else:
            due=now
        u.put('trackingevents',ship['event_id'],remarks=eta_note(due))
        u.put('deliveries',did,delivery_status=target,next_auto_advance_at=due)
        u.add('trackingevents',delivery_id=did,event_type=target,event_time=now,remarks=target+' (ADMIN SIMULATION)')
        if target=='IN_TRANSIT':
            u.notify(o['buyer_id'],'IN_TRANSIT:'+did,'Your parcel for '+o['order_id']+' is in transit.')
        else:
            for recipient in (o['buyer_id'],o['seller_id']):
                u.notify(recipient,'DELIVERED:'+did,'Parcel for '+o['order_id']+' delivered. Buyer can now confirm receipt.')
        return {'ok':True,'tracking':target}
    elif name in ('delivery.register','delivery.ship','delivery.cancel','delivery.delivered','delivery.receipt'):
        o=u.one('orders',d.get('id'),lock=True)
        seller_action=name in ('delivery.register','delivery.ship','delivery.cancel')
        role(actor,'SELLER' if seller_action else 'BUYER')
        require(o['seller_id' if seller_action else 'buyer_id']==uid,'Access denied',403)
        rows=u.rows('deliveries',order_id=o['order_id']); delivery=rows[0] if rows else None
        if name=='delivery.receipt' and o['order_status']=='COMPLETED' and delivery and delivery['receipt_confirmed_at']: return {'ok':True}
        require(o['order_status']=='PAID','Delivery requires a paid order',409)
        if name in ('delivery.register','delivery.ship'):
            if delivery and delivery['delivery_status'] in ('SHIPPED','IN_TRANSIT','DELIVERED') and name=='delivery.ship': return {'ok':True}
            require(not delivery or delivery['delivery_status'] in ('PENDING','CANCELLED'),'Delivery cannot be edited after shipment',409)
            courier=string(d.get('courier'),100)
            require(courier in COURIERS, 'Choose a supported courier')
            # Order IDs are unique and never reused. No real carrier tracking number.
            values=dict(courier_name=courier,tracking_number='SL-DEMO-'+o['order_id'],delivery_status='PENDING')
            if delivery:
                require(delivery['delivery_status'] != 'CANCELLED','Cancelled delivery cannot be reused',409)
                u.put('deliveries',delivery['delivery_id'],**values)
            else: delivery=u.add('deliveries',order_id=o['order_id'],**values)
            if name=='delivery.ship':
                # SL_SETTINGS_DELIVERY_RANGE_V1
                cap = u.setting('delivery_cooldown_seconds')
                require(cap.is_finite() and cap == int(cap) and 1 <= cap <= 1209600, 'Invalid delivery timing setting; ask an administrator', 409)
                # SL_DELIVERY_TWO_RANGES_V2
                ranges = delivery_stage_ranges({row['setting_key']: row['setting_value'] for row in u.rows('platformsettings')})
                first, eta = deadlines(now, getattr(settings, 'delivery_demo_mode', False), stage_ranges=ranges)
                u.put('deliveries',delivery['delivery_id'],delivery_status='SHIPPED',next_auto_advance_at=first)
                u.add('trackingevents',delivery_id=delivery['delivery_id'],event_type='SHIPPED',event_time=now,remarks=eta_note(eta))
                u.notify(o['buyer_id'],'SHIPPED:'+delivery['delivery_id'],'Your parcel for ' + o['order_id'] + ' has shipped.')
        else:
            require(delivery is not None,'Delivery not registered',409)
            if name=='delivery.cancel':
                if delivery['delivery_status']=='CANCELLED': return {'ok':True}
                require(delivery['delivery_status']=='PENDING','Cannot cancel after shipment',409)
                u.put('deliveries',delivery['delivery_id'],delivery_status='CANCELLED'); event(u,delivery,'CANCELLED','SELLER',now)
                u.notify(o['buyer_id'], 'DELIVERY_CANCELLED:'+delivery['delivery_id'], 'Shipment cancelled for '+o['order_id']+'. Contact the seller or open a case.')
            elif name=='delivery.delivered':
                # Old clients cannot mark a shipment delivered manually.
                require(delivery['delivery_status']=='DELIVERED','Delivery updates automatically; wait for the parcel to arrive.',409)
                return {'ok':True}
            else:
                require(delivery['delivery_status']=='DELIVERED','Wait for delivery before confirming receipt',409)
                u.put('deliveries',delivery['delivery_id'],receipt_confirmed_at=now); event(u,delivery,'RECEIPT_CONFIRMED','BUYER',now)
                u.put('orders',o['order_id'],order_status='COMPLETED')
                for recipient in (o['buyer_id'],o['seller_id']): u.notify(recipient,'ORDER_COMPLETED:'+o['order_id'],'Buyer confirmed receipt for ' + o['order_id'])
    elif name in ('review.save','review.remove'):
        role(actor,'BUYER'); o=owned(u,'orders',d.get('id'),actor,'buyer_id')
        require(o['order_status']=='COMPLETED','Reviews require a completed order',409)
        rows=u.rows('reviews',order_id=o['order_id'])
        require(not rows or rows[0]['reviewer_id']==uid,'Review ownership mismatch',409)
        if name=='review.remove':
            require(bool(rows),'Review not found',404); u.put('reviews',rows[0]['review_id'],removed_at=now)
        else:
            values=dict(rating=integer(d.get('rating'),1,5),comment=string(d.get('text'),120,True),removed_at=None)
            if rows: u.put('reviews',rows[0]['review_id'],**values)
            else: u.add('reviews',order_id=o['order_id'],reviewer_id=uid,created_at=now,**values)
    elif name=='case.create':
        kind=d.get('caseType','ORDER_DISPUTE'); target={'USER_REPORT':'reported_user_id','PRODUCT_REPORT':'product_id','ORDER_DISPUTE':'order_id'}
        require(kind in target,'Invalid case type'); identity=d.get('orderId') if kind=='ORDER_DISPUTE' else d.get('subjectId')
        if kind=='ORDER_DISPUTE':
            o=u.one('orders',identity); require(uid in (o['buyer_id'],o['seller_id']) and o['order_status'] in ('PAID','COMPLETED'),'Choose your paid/completed order',403)
        elif kind=='USER_REPORT': u.one('users',identity); require(identity!=uid,'Cannot report yourself')
        else: u.one('products',identity)
        case=u.add('reportsdisputes',reporter_id=uid,case_type=kind,description=string(d.get('details'),120),case_status='OPEN',created_at=now,**{target[kind]:identity})
        for a in u.rows('users',role='ADMIN'): u.notify(a['user_id'],'CASE_CREATED:'+case['case_id'],'New report or dispute.')
    elif name=='case.withdraw':
        c=owned(u,'reportsdisputes',d.get('id'),actor,'reporter_id'); require(c['case_status']=='OPEN','Case already closed',409)
        u.put('reportsdisputes',c['case_id'],case_status='WITHDRAWN')
    elif name=='case.resolve':
        role(actor,'ADMIN'); c=u.one('reportsdisputes',d.get('id'),lock=True); require(c['case_status']=='OPEN','Case already closed',409)
        amount=money(d.get('refund',0)); note=string(d.get('note'),120)
        if amount:
            require(c['case_type']=='ORDER_DISPUTE','Refund requires an order dispute')
            order = u.one('orders', c['order_id'], lock=True)
            payments = u.rows('payments',order_id=c['order_id'])
            require(bool(payments), 'This order has no payment record', 409)
            p = payments[0]
            require(order['order_status'] in ('PAID','COMPLETED') and p['payment_status']=='SUCCESS', 'Only a successfully paid, not yet refunded order is eligible', 409)
            require(not approved_payouts(u.rows('reportsdisputes',order_id=c['order_id']), p['amount']), 'A payout is already authorised for this order', 409)
            require(amount<=payout_limit(p['amount']), 'Total payout exceeds the maximum of three times the payment')
        # The existing database has a 120-character resolution field. Reserve
        # room for the execution marker before approving additional compensation.
        record=dict(note=note,refund_amount=format(amount,'.2f'))
        needs_marker=bool(amount and amount>p['amount'])
        encoded=json.dumps(record,ensure_ascii=False,separators=(',', ':'))
        eventual=json.dumps(dict(record,compensated=True),ensure_ascii=False,separators=(',', ':')) if needs_marker else encoded
        require(len(eventual)<=120, 'Decision note is too long for this payout record. Shorten the note (including quotation marks).')
        u.put('reportsdisputes',c['case_id'],case_status='RESOLVED',resolved_by=uid,resolved_at=now,resolution_note=encoded)
        u.notify(c['reporter_id'],'CASE_RESOLVED:'+c['case_id'],'Your case has been resolved.')
    elif name=='refund':
        role(actor,'ADMIN'); require(settings.enable_simulated_payments,'Simulated refunds disabled',403)
        o=u.one('orders',d.get('id'),lock=True); p=u.rows('payments',order_id=o['order_id'])[0]
        if p['payment_status']=='REFUNDED': return {'ok':True}
        cases=approved_payouts(u.rows('reportsdisputes',order_id=o['order_id']), p['amount'])
        require(bool(cases) and p['payment_status']=='SUCCESS' and o['order_status'] in ('PAID','COMPLETED'),'No eligible refund authorisation',409)
        c, info, total=max(cases,key=lambda entry:(ms(entry[0].get('resolved_at')) or 0,entry[0]['case_id']))
        refund=min(total,p['amount']); extra=total-refund
        if extra:
            # Store the simulated extra payout on its approved case. The payment
            # row's refund amount remains bounded by the actual paid principal.
            encoded=json.dumps(dict(info,compensated=True),ensure_ascii=False,separators=(',', ':'))
            require(len(encoded)<=120,'Decision note is too long to process compensation',409)
            u.put('reportsdisputes',c['case_id'],resolution_note=encoded)
        u.put('payments',p['payment_id'],payment_status='REFUNDED',refund_amount=refund,refund_reason=info['note'],refunded_at=now)
        message=f"Payout of RM {total:,.2f} (simulation) processed for {o['order_id']}"
        for recipient in (o['buyer_id'], o['seller_id']):
            u.notify(recipient,'REFUNDED:'+o['order_id'],message)
    elif name=='catalog.setup':
        role(actor,'ADMIN'); ensure_categories(u)
    elif name=='listing.save':
        from app.product_image import image_url
        role(actor,'SELLER'); price=money(d.get('price'),Decimal('.01'))
        model=find_or_create_model(u,d['catalog']) if 'catalog' in d else u.one('productmodels',d.get('modelId'))
        condition=string(d.get('condition'),50)
        require(condition in CONDITIONS or condition=='Like new','Invalid condition')
        spec=parse_variant(model)
        require(d.get('battery') in (None,'') or spec and spec['category']=='Smartphones','Battery health is only available for smartphones')
        pct=money(d.get('minOfferPct',80)); require(pct<=100,'Invalid minimum offer percentage')
        stock=integer(d.get('stock'), 0 if d.get('id') else 1); enabled=d.get('enabled',True); require(type(enabled) is bool,'Invalid listing flag')
        values=dict(model_id=model['model_id'],price=price,minimum_offer_price=(price*pct/100).quantize(Decimal('.01')),
                    condition=condition,appearance_note=listing_note(d.get('desc',''),d.get('battery')),on_hand_qty=stock,listing_enabled=enabled)
        from app.photo_upload import verify_receipt
        existing = owned(u,'products',d['id'],actor,'seller_id') if d.get('id') else None
        photo = image_url(d.get('imageUrl', existing.get('image_url') if existing else None))
        require(bool(photo) or spec is not None, 'Upload a photo before publishing or saving this legacy listing')
        if photo and (not existing or photo != existing.get('image_url')):
            verify_receipt(photo, uid, d.get('uploadToken'), settings)
        values['image_url'] = photo
        if 'originalPrice' in d:
            original = None if d['originalPrice'] is None else money(d['originalPrice'], Decimal('.01'))
            require(original is None or original >= price, 'Original price must not be below the selling price')
            has_discount_field = 'original_price' in u.t['products'].c
            require(original is None or has_discount_field, 'Discounts require migration 007; contact the administrator', 503)
            if has_discount_field: values['original_price'] = original if original is not None and original > price else None
            values['minimum_offer_price'] = Decimal('.01')
        elif existing and existing.get('original_price') is not None and existing['original_price'] < price:
            values['original_price'] = None
        if d.get('id'):
            p=owned(u,'products',d['id'],actor,'seller_id'); require(stock>=p['reserved_qty'],'Stock cannot be below reservations')
            if p.get('model_id') is not None and p['model_id'] != model['model_id']:
                require(not u.rows('orderitems',product_id=p['product_id']),'Create a new listing to change the model of an ordered item',409)
            require(not enabled or p['listing_enabled'],'Ask Admin to restore disabled listings',403)
            u.stock(p,**values)
        else:
            u.add('products',seller_id=uid,reserved_qty=0,created_at=now,**values)
    elif name=='listing.moderate':
        role(actor,'ADMIN'); p=u.one('products',d.get('id'),lock=True); require(type(d.get('enabled')) is bool,'Invalid flag')
        require(not d['enabled'] or u.one('users',p['seller_id'])['account_status']=='ACTIVE','Seller is restricted')
        u.stock(p,listing_enabled=d['enabled'])
        u.notify(p['seller_id'],'MODERATION:'+u.identifier('revision'),'Listing availability changed by administrator.')
    elif name=='account.status':
        role(actor,'ADMIN'); require(d.get('id')!=uid,'Cannot restrict your own admin account')
        user=u.one('users',d.get('id')); require(user['role']!='ADMIN','Admin accounts cannot be changed here',403)
        require(d.get('status') in ('ACTIVE','SUSPENDED','DEACTIVATED'),'Invalid account status')
        u.put('users',user['user_id'],account_status=d['status'])
        # SL_INDEPENDENT_ACCOUNT_LISTINGS_V1: account restrictions do not overwrite independent listing flags.
        # Catalogue, cart, offers and checkout enforce seller account status separately.
    elif name in ('category.save','category.delete'):
        role(actor,'ADMIN'); old=d.get('old') or d.get('name'); rows=u.rows('categories',category_name=old)
        require(old not in CATALOG['categories'] or (name=='category.save' and not d.get('old')), 'Standard electronics categories cannot be renamed or deleted')
        if name=='category.delete':
            require(bool(rows),'Category not found',404); require(not u.rows('productmodels',category_id=rows[0]['category_id']),'Category is in use',409)
            u.delete('categories',rows[0]['category_id'])
        elif d.get('old'):
            require(bool(rows),'Category not found',404); u.put('categories',rows[0]['category_id'],category_name=string(d.get('name'),100))
        else: u.add('categories',category_name=string(d.get('name'),100))
    elif name=='settings.save':
        role(actor,'ADMIN')
        values={'payment_timeout_seconds':integer(d.get('paymentMinutes'),1,1440)*60,
                'offer_expiration_seconds':integer(d.get('offerHours'),1,168)*3600,
                'delivery_cooldown_seconds':integer(d.get('cooldownSeconds'),3,1209600)}
        if 'trustedMinReviews' in d:
            values['trusted_seller_min_reviews']=integer(d['trustedMinReviews'],1,10000)
        if 'trustedMinRating' in d:
            rating=money(d['trustedMinRating'],Decimal('1'))
            require(rating<=Decimal('5'),'Trusted seller rating must be 1 to 5')
            values['trusted_seller_min_rating']=rating
        stage_fields = ('shipMin', 'shipMax', 'transitMin', 'transitMax')
        if any(k in d for k in stage_fields):
            require(all(k in d for k in stage_fields), 'All four stage limits are required')
            # SL_DELIVERY_DAYS_FIX_V3
            ranges = tuple(integer(d[k],1,604800) for k in stage_fields)
            require(valid_stage_ranges(ranges), 'Invalid delivery stage limits')
            require(ranges[1]+ranges[3] == values['delivery_cooldown_seconds'], 'Delivery maximum does not match stage limits')
            values.update(zip(STAGE_KEYS,ranges))
        for key,value in values.items():
            fields = dict(setting_value=str(value),updated_by=uid,updated_at=now)
            if key in STAGE_KEYS and not u.rows('platformsettings',setting_key=key):
                u.add('platformsettings',setting_key=key,value_type='INTEGER',description='Simulated delivery stage duration in seconds',**fields)
            else:
                u.put('platformsettings',key,**fields)
    else: fail('Unknown operation',404)
    return {'ok':True}
