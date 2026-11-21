"""Cross-record fixture checks; these are not a replacement for business services."""
from decimal import Decimal


def validate_business_data(data):
    def require(condition, message):
        if not condition:
            raise ValueError(message)

    users = {r['user_id']: r for r in data['Users']}
    products = {r['product_id']: r for r in data['Products']}
    addresses = {r['address_id']: r for r in data['Addresses']}
    orders = {r['order_id']: r for r in data['Orders']}
    items = {r['order_item_id']: r for r in data['OrderItems']}
    offers = {r['offer_id']: r for r in data['Offers']}
    payments = {r['order_id']: r for r in data['Payments']}
    deliveries = {r['order_id']: r for r in data['Deliveries']}
    for r in users.values():
        require(r['email'] == r['email'].strip().lower(), 'Email must be normalized')
    for r in products.values():
        price, minimum = Decimal(r['price']), Decimal(r['minimum_offer_price'])
        stock, reserved = int(r['on_hand_qty']), int(r['reserved_qty'])
        require(price > 0 and 0 <= minimum <= price, 'Invalid product price bounds')
        require(0 <= reserved <= stock, 'Invalid inventory bounds')
        expected = 'UNAVAILABLE' if r['listing_enabled'] == 'FALSE' else 'SOLD' if stock == 0 else 'AVAILABLE' if stock > reserved else 'RESERVED'
        require(r['product_status'] == expected, 'Product status disagrees with inventory')
        require(users[r['seller_id']]['role'] == 'SELLER', 'Product owner must be seller')
    for table in ('CartItems', 'OrderItems'):
        require(all(int(r['quantity']) > 0 for r in data[table]), 'Quantity must be positive')
    for r in offers.values():
        require(Decimal(r['offer_price']) > 0 and r['expires_at'] > r['created_at'], 'Invalid offer price/deadline')
        require(users[r['buyer_id']]['role'] == 'BUYER', 'Offer actor must be buyer')
    for r in orders.values():
        require(users[r['buyer_id']]['role'] == 'BUYER' and users[r['seller_id']]['role'] == 'SELLER', 'Invalid order roles')
        require(addresses[r['address_id']]['user_id'] == r['buyer_id'], 'Order address belongs to another user')
        require(r['expires_at'] > r['created_at'], 'Invalid payment deadline')
        if r['order_status'] == 'CANCELLED':
            require(bool(r['cancellation_reason']), 'Cancellation requires reason')
        lines = [i for i in items.values() if i['order_id'] == r['order_id']]
        require(bool(lines), 'Order requires at least one item')
        for line in lines:
            require(products[line['product_id']]['seller_id'] == r['seller_id'], 'Order crosses seller boundary')
            require(Decimal(line['unit_price_snapshot']) > 0, 'Snapshot price must be positive')
        total = sum(Decimal(i['unit_price_snapshot']) * int(i['quantity']) for i in lines)
        payment = payments.get(r['order_id'])
        if payment:
            require(Decimal(payment['amount']) == total, 'Payment total does not match order items')
        if r['order_status'] in ('PAID', 'COMPLETED'):
            require(payment is not None and payment['payment_status'] in ('SUCCESS', 'REFUNDED'), 'Paid order lacks settlement')
        if r['order_status'] == 'COMPLETED':
            delivery = deliveries.get(r['order_id'])
            require(delivery is not None and delivery['delivery_status'] == 'DELIVERED' and bool(delivery['receipt_confirmed_at']), 'Completed order lacks receipt')
    used_lines = set()
    for r in data['OfferRedemptions']:
        require(r['order_item_id'] not in used_lines, 'Only one offer per purchased line (application rule)')
        used_lines.add(r['order_item_id'])
        offer, item = offers[r['offer_id']], items[r['order_item_id']]
        order = orders[item['order_id']]
        require(offer['offer_status'] == 'ACCEPTED' and offer['product_id'] == item['product_id'] and offer['buyer_id'] == order['buyer_id'], 'Ineligible offer redemption')
        require(offer['created_at'] <= order['created_at'] < offer['expires_at'], 'Offer expired before checkout')
        require(Decimal(offer['offer_price']) == Decimal(item['unit_price_snapshot']), 'Offer price differs from purchased price')
    for r in data['Reviews']:
        order = orders[r['order_id']]
        require(order['order_status'] == 'COMPLETED' and r['reviewer_id'] == order['buyer_id'], 'Review requires completed order buyer')
        require(1 <= int(r['rating']) <= 5, 'Review rating out of range')
    for r in data['ReportsDisputes']:
        target = {'USER_REPORT':'reported_user_id','PRODUCT_REPORT':'product_id','ORDER_DISPUTE':'order_id'}[r['case_type']]
        require(all((r[k] is not None) == (k == target) for k in ('reported_user_id','product_id','order_id')), 'Case requires exactly one matching subject')
        if r['case_status'] == 'RESOLVED':
            require(r['resolved_by'] is not None and users[r['resolved_by']]['role'] == 'ADMIN' and bool(r['resolution_note']) and bool(r['resolved_at']), 'Resolution requires admin and closure evidence')
    for r in data['PlatformSettings']:
        require(users[r['updated_by']]['role'] == 'ADMIN', 'Settings updater must be admin')
        value = r['setting_value']
        if r['value_type'] == 'INTEGER': int(value)
        elif r['value_type'] == 'DECIMAL': require(Decimal(value).is_finite(), 'Invalid decimal setting')
        elif r['value_type'] == 'BOOLEAN': require(value in ('TRUE','FALSE'), 'Invalid boolean setting')
