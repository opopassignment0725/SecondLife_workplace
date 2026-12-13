"""Map physical rows to existing frontend view models; filter private data server-side."""
import json
from datetime import timezone
from decimal import Decimal, InvalidOperation
from app.shipping import parse_eta, delivery_stage_ranges
from app.catalog import parse_variant, parse_note


def ms(value):
    return int(value.replace(tzinfo=timezone.utc).timestamp() * 1000) if value else None


def resolution(value):
    try:
        obj = json.loads(value or '{}')
        return obj if isinstance(obj, dict) else {'note': value}
    except ValueError:
        return {'note': value or ''}


def payout_limit(paid):
    return min(Decimal(str(paid))*3, Decimal('99999999.99'))


def approved_payouts(cases, paid):
    """Decode valid administrator authorisations, including legacy refunds."""
    result=[]
    for c in cases:
        if c.get('case_type')!='ORDER_DISPUTE' or c.get('case_status')!='RESOLVED' or not c.get('resolved_by'):
            continue
        info=resolution(c.get('resolution_note'))
        try:
            amount=Decimal(str(info.get('refund_amount') or 0))
            if not (amount.is_finite() and 0<amount<=payout_limit(paid) and amount==amount.quantize(Decimal('.01'))):
                continue
        except (InvalidOperation, ValueError):
            continue
        if not isinstance(info.get('note'), str):
            continue
        result.append((c,info,amount))
    return result


def payout_record(total, paid):
    principal=min(total, paid)
    return dict(amount=float(total), refundAmount=float(principal), compensationAmount=float(total-principal))


def notification_text(n, raw):
    """Present event-specific copy, including legacy notices, without rewriting history."""
    kind, _, identity = n.get('event_key', '').partition(':')
    titles = {'ORDER_PAID': 'Payment received', 'ORDER_COMPLETED': 'Order completed',
              'ORDER_CANCELLED': 'Order cancelled', 'SHIPPED': 'Order shipped',
              'IN_TRANSIT': 'Parcel in transit', 'DELIVERED': 'Delivery confirmed',
              'DELIVERY_CANCELLED': 'Shipment cancelled', 'REFUNDED': 'Refund processed',
              'OFFER_CREATED': 'New offer received', 'OFFER_ACCEPTED': 'Offer accepted',
              'OFFER_REJECTED': 'Offer declined', 'OFFER_WITHDRAWN': 'Offer withdrawn',
              'OFFER_EXPIRED': 'Offer expired', 'CASE_CREATED': 'New case opened',
              'CASE_RESOLVED': 'Case resolved', 'MODERATION': 'Listing availability changed'}
    body = n['message'].replace('Simulated ', '').replace('simulated ', '')
    if kind == 'ORDER_PAID':
        payment = next((p for p in raw.get('payments', []) if p['order_id'] == identity), None)
        if payment:
            body = f"Buyer paid RM {payment['amount']:,.2f} for {identity}"
    elif kind == 'ORDER_COMPLETED':
        body = 'Buyer confirmed receipt for ' + identity
    elif kind in ('SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'DELIVERY_CANCELLED'):
        delivery = next((d for d in raw.get('deliveries', []) if d['delivery_id'] == identity), None)
        if delivery:
            endings = {'SHIPPED': ' has shipped.', 'IN_TRANSIT': ' is in transit.',
                       'DELIVERED': ' has been delivered. Receipt confirmation is still required.',
                       'DELIVERY_CANCELLED': ' shipment was cancelled. Contact the seller or open a case.'}
            body = 'Parcel for ' + delivery['order_id'] + endings[kind]
    elif identity and kind != 'MODERATION' and identity not in body:
        body = identity + ' · ' + body
    return dict(title=titles.get(kind, kind.replace('_', ' ').capitalize() or 'Account update'), body=body)


def state(u, actor):
    uid = actor['user_id']
    admin = actor['role'] == 'ADMIN'
    raw = u.snapshot_rows()
    users = {r['user_id']: r for r in raw['users']}
    categories = {r['category_id']: r['category_name'] for r in raw['categories']}
    models = {r['model_id']: r for r in raw['productmodels']}
    orders = [o for o in raw['orders'] if admin or uid in (o['buyer_id'], o['seller_id'])]
    order_ids = {o['order_id'] for o in orders}
    order_items = [i for i in raw['orderitems'] if i['order_id'] in order_ids]
    wishes = [w for w in raw['wishlist'] if w['user_id'] == uid]
    carts = {c['cart_id'] for c in raw['cart'] if c['user_id'] == uid}
    cart = [c for c in raw['cartitems'] if c['cart_id'] in carts]
    product_ids = {i['product_id'] for i in order_items + wishes + cart}
    product_ids |= {o['product_id'] for o in raw['offers'] if o['buyer_id'] == uid}
    products = [p for p in raw['products'] if admin or p['seller_id'] == uid or p['product_id'] in product_ids
                or (p['listing_enabled'] and users[p['seller_id']]['account_status'] == 'ACTIVE')]
    product_map = {p['product_id']: p for p in raw['products']}
    redemptions = {r['offer_id']: r['order_item_id'] for r in raw['offerredemptions']}
    offers = [o for o in raw['offers'] if admin or o['buyer_id'] == uid or product_map[o['product_id']]['seller_id'] == uid]
    payments = {p['order_id']: p for p in raw['payments']}
    deliveries = {d['order_id']: d for d in raw['deliveries'] if d['order_id'] in order_ids}
    cases = [c for c in raw['reportsdisputes'] if admin or c['reporter_id'] == uid
             or (c['order_id'] in order_ids and actor['role'] == 'SELLER')]
    public_users = {uid} | {p['seller_id'] for p in products}
    public_users |= {o[k] for o in orders for k in ('buyer_id', 'seller_id')}
    public_users |= {o['buyer_id'] for o in offers}
    result = dict(version=1, actor=uid, accounts=[], products=[], cart=[], offers=[], orders=[],
                  cases=[], reviews=[], publicReviews=[], addresses=[], wishlist=[], notices=[], events=[], categories=list(categories.values()),
                  models=[dict(id=m['model_id'], name=m['model_name'], category=categories[m['category_id']], catalog=parse_variant(m)) for m in models.values()],
                  settings={})
    eligible_ratings = {}
    all_orders = {o['order_id']: o for o in raw['orders']}
    visible_sellers = {p['seller_id'] for p in products} | {uid}
    # Public reviews are separate from private order/review-management records.
    # Do not disclose buyer identity, order IDs, contact details or addresses.
    for review in raw['reviews']:
        order = all_orders[review['order_id']]
        if not review['removed_at'] and order['order_status'] == 'COMPLETED' and review['reviewer_id'] == order['buyer_id']:
            seller_id = order['seller_id']
            eligible_ratings.setdefault(seller_id, []).append(review['rating'])
            if seller_id in visible_sellers:
                result['publicReviews'].append(dict(sellerId=seller_id, rating=review['rating'],
                    text=review['comment'] or '', createdAt=ms(review.get('created_at'))))
    result['publicReviews'].sort(key=lambda r: r['createdAt'] or 0, reverse=True)
    milestones = {(e['delivery_id'], e['event_type']): e['event_time'] for e in raw['trackingevents']}
    shipment_etas = {e['delivery_id']:parse_eta(e.get('remarks')) for e in raw['trackingevents'] if e['event_type']=='SHIPPED'}
    settings = {s['setting_key']: s['setting_value'] for s in raw['platformsettings']}
    trusted_minimum = int(settings['trusted_seller_min_reviews'])
    trusted_threshold = float(settings['trusted_seller_min_rating'])
    for r in raw['users']:
        ratings = eligible_ratings.get(r['user_id'], [])
        rating = round(sum(ratings)/len(ratings), 2) if ratings else 0
        if admin or r['user_id'] in public_users:
            result['accounts'].append(dict(id=r['user_id'], name=r['name'], email=r['email'] if admin or r['user_id'] == uid else '',
                phone='', region=r.get('region'), role=actor['role'] if r['user_id'] == uid else r['role'],
                sellerEnabled=r['role'] == 'SELLER', status=r['account_status'], rating=rating, reviewCount=len(ratings),
                trusted=bool(ratings and len(ratings) >= trusted_minimum and rating >= trusted_threshold),
                sales=sum(o['seller_id']==r['user_id'] and o['order_status']=='COMPLETED' for o in raw['orders']), since=r['created_at'].year))
    # SL_INDEPENDENT_ACCOUNT_LISTINGS_V1: admin sees stored flag; other clients see effective availability.
    for p in products:
        m = models[p['model_id']]
        spec=parse_variant(m)
        description,battery=parse_note(p.get('appearance_note')) if spec else (p.get('appearance_note') or '',None)
        result['products'].append(dict(id=p['product_id'], title=m['model_name'], category=categories[m['category_id']],
            modelId=p['model_id'], condition=p['condition'], price=float(p['price']), originalPrice=float(p['original_price']) if p.get('original_price') is not None else None, stock=p['on_hand_qty'], reserved=p['reserved_qty'],
            enabled=bool(p['listing_enabled'] and (admin or users[p['seller_id']]['account_status'] == 'ACTIVE')), sellerId=p['seller_id'], minOfferPct=float(p['minimum_offer_price'] / p['price'] * 100), minimumOfferPrice=float(p['minimum_offer_price']),
            desc=description if spec else description or m['model_description'] or '', catalog=spec, batteryHealth=battery, imageUrl=p.get('image_url'), hue=160))
    for c in cart:
        result['cart'].append(dict(id=c['cart_item_id'], buyerId=uid, productId=c['product_id'], qty=c['quantity'],
            unitPrice=float(product_map[c['product_id']]['price']), status=c['item_status'], revision=c['line_revision']))
    for o in offers:
        result['offers'].append(dict(id=o['offer_id'], buyerId=o['buyer_id'], productId=o['product_id'], proposed=float(o['offer_price']),
            accepted=float(o['offer_price']) if o['offer_status'] == 'ACCEPTED' else None, status=o['offer_status'],
            createdAt=ms(o['created_at']), expiresAt=ms(o['expires_at']), usedBy=redemptions.get(o['offer_id'])))
    # Index case rows once; validate each against its authoritative payment.
    cases_by_order = {}
    for c in raw['reportsdisputes']:
        if c['order_id'] in order_ids:
            cases_by_order.setdefault(c['order_id'], []).append(c)
    visible_case_ids = {c['case_id'] for c in cases}
    for o in orders:
        oid = o['order_id']; payment = payments.get(oid); delivery = deliveries.get(oid, {})
        items = [i for i in order_items if i['order_id'] == oid]
        total = sum(i['quantity'] * i['unit_price_snapshot'] for i in items)
        view = dict(id=oid, buyerId=o['buyer_id'], sellerId=o['seller_id'], status='AWAITING_PAYMENT' if o['order_status'] == 'PENDING' else o['order_status'],
            lines=[dict(productId=i['product_id'], title=i['product_title_snapshot'], qty=i['quantity'], unitPrice=float(i['unit_price_snapshot']),
                        cartLineId='', cartLineQty=i['quantity']) for i in items],
            subtotal=float(total), total=float(total), shipping=0,
            address=', '.join(o[k + '_snapshot'] for k in ('recipient_name', 'phone', 'shipping_address')),
            shippingContact=dict(name=o['recipient_name_snapshot'], phone=o['phone_snapshot'], fullAddress=o['shipping_address_snapshot']),
            createdAt=ms(o['created_at']), payDeadline=ms(o['expires_at']), revision={}, failedAttempts=0,
            cancelReason=o['cancellation_reason'], tracking=delivery.get('delivery_status', 'PENDING'),
            shippedAt=ms(milestones.get((delivery.get('delivery_id'),'SHIPPED'))), nextAdvanceAt=ms(delivery.get('next_auto_advance_at')), estimatedDeliveryAt=ms(shipment_etas.get(delivery.get('delivery_id')) or (delivery.get('next_auto_advance_at') if delivery.get('delivery_status') in ('IN_TRANSIT','DELIVERED') else None)),
            transitAt=ms(milestones.get((delivery.get('delivery_id'),'IN_TRANSIT'))), deliveredAt=ms(milestones.get((delivery.get('delivery_id'),'DELIVERED'))), receivedAt=ms(delivery.get('receipt_confirmed_at')),
            courier=delivery.get('courier_name'), trackingNumber=delivery.get('tracking_number'), paidAt=ms(payment.get('paid_at')) if payment else None,
            paymentStatus=payment.get('payment_status') if payment else None, paidAmount=float(payment['amount']) if payment else None)
        if admin or uid == o['seller_id']:
            view['dispatchAddress'] = o.get('dispatch_address_snapshot')
        # Executed principal is authoritative on the payment row. Extra simulated
        # compensation is recognised only when its case has an execution marker.
        if payment:
            paid=Decimal(str(payment['amount']))
            approved=approved_payouts(cases_by_order.get(oid, []),paid)
            if payment.get('payment_status')=='REFUNDED':
                principal=Decimal(str(payment.get('refund_amount') or 0))
                executed=[entry for entry in approved if entry[1].get('compensated') is True and entry[2]>paid and principal==paid]
                total=principal
                if executed:
                    _,_,total=max(executed,key=lambda entry:(ms(entry[0].get('resolved_at')) or 0,entry[0]['case_id']))
                view['refund']=dict(**payout_record(total,paid),reason=payment.get('refund_reason') or '',processed=True,executedAt=ms(payment.get('refunded_at')))
            elif payment.get('payment_status')=='SUCCESS' and approved:
                c,info,total=max(approved,key=lambda entry:(ms(entry[0].get('resolved_at')) or 0,entry[0]['case_id']))
                visible=c['case_id'] in visible_case_ids
                view['refund']=dict(**payout_record(total,paid),reason=info.get('note','') if visible else 'Approved order refund',caseId=c['case_id'] if visible else None,processed=False,executedAt=None)
        result['orders'].append(view)
    for c in cases:
        order = next((o for o in orders if o['order_id'] == c['order_id']), {})
        result['cases'].append(dict(id=c['case_id'], reporterId=c['reporter_id'], sellerId=order.get('seller_id', ''),
            orderId=c['order_id'] or '', productId=c['product_id'] or '', subjectId=c['reported_user_id'] or '', type=c['case_type'], caseType=c['case_type'],
            details=c['description'], status=c['case_status'], createdAt=ms(c['created_at']),
            resolution=resolution(c['resolution_note']).get('note', ''), resolvedBy=c['resolved_by']))
    for r in raw['reviews']:
        if r['order_id'] in order_ids:
            item = next((i for i in order_items if i['order_id'] == r['order_id']), {})
            result['reviews'].append(dict(id=r['review_id'], orderId=r['order_id'], productId=item.get('product_id', ''),
                reviewerId=r['reviewer_id'], rating=r['rating'], text=r['comment'] or '', removed=bool(r['removed_at'])))
    for a in raw['addresses']:
        if a['user_id'] == uid:
            result['addresses'].append(dict(id=a['address_id'], userId=uid, label=a.get('address_label','Address'), name=a['recipient_name'], phone=a['phone'],
                fullAddress=a['full_address'], isDefault=a['is_default'], isDefaultDispatch=a.get('is_default_dispatch',False), parts=a.get('address_parts')))
    result['wishlist'] = [dict(userId=uid, productId=w['product_id'], note=w['note'] or '') for w in wishes]
    result['notices'] = [dict(id=n['notification_id'], recipientId=uid, **notification_text(n, raw), at=ms(n['created_at']), read=bool(n['read_at']))
                         for n in raw['notifications'] if n['recipient_id'] == uid]
    delivery_orders = {d['delivery_id']: oid for oid, d in deliveries.items()}
    result['events'] = [dict(id=e['event_id'], orderId=delivery_orders[e['delivery_id']], type=e['event_type'], at=ms(e['event_time']), source='ADMIN' if e.get('remarks') in ('IN_TRANSIT (ADMIN SIMULATION)','DELIVERED (ADMIN SIMULATION)') else {'SHIPPED':'SELLER','CANCELLED':'SELLER','IN_TRANSIT':'SYSTEM','DELIVERED':'SYSTEM' if e.get('remarks')=='DELIVERED (SYSTEM)' else 'BUYER','RECEIPT_CONFIRMED':'BUYER'}[e['event_type']])
                        for e in raw['trackingevents'] if e['delivery_id'] in delivery_orders]
    settings = {s['setting_key']: float(s['setting_value']) for s in raw['platformsettings']}
    result['settings'] = dict(paymentMinutes=settings['payment_timeout_seconds']/60, offerHours=settings['offer_expiration_seconds']/3600,
                              cooldownSeconds=settings['delivery_cooldown_seconds'])
    # SL_SETTINGS_DELIVERY_RANGE_V1
    if admin:
        result['sellerReputationSettings']=dict(minimumReviews=settings['trusted_seller_min_reviews'], minimumRating=settings['trusted_seller_min_rating'])
        # SL_DELIVERY_TWO_RANGES_V2
        result['deliveryStageSettings']=dict(zip(('shipMin','shipMax','transitMin','transitMax'),delivery_stage_ranges(settings)))
    return result

# SL_DISCOUNT_ADMIN_DELIVERY_V1
