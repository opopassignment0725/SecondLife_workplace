"""PostgreSQL-only repository and transaction utilities."""
from datetime import datetime
from decimal import Decimal, InvalidOperation
from threading import Lock
from fastapi import HTTPException
from sqlalchemy import MetaData, select, text, true
from sqlalchemy.dialects.postgresql import array_agg, aggregate_order_by

TABLES = 'users addresses categories productmodels products wishlist cart cartitems offers orders orderitems offerredemptions payments deliveries trackingevents reviews reportsdisputes notifications platformsettings'.split()
PREFIX = {'users': 'UID', 'addresses': 'ADD', 'categories': 'CAT', 'productmodels': 'MOD',
          'products': 'PROD', 'wishlist': 'WISH', 'cart': 'CART', 'cartitems': 'CTI',
          'offers': 'OFR', 'orders': 'ORD', 'orderitems': 'OIT', 'payments': 'PAY',
          'deliveries': 'DLV', 'trackingevents': 'EVT', 'reviews': 'REV',
          'reportsdisputes': 'CAS', 'notifications': 'NTF'}
PK = dict(zip(TABLES, 'user_id address_id category_id model_id product_id wishlist_id cart_id cart_item_id offer_id order_id order_item_id offer_id payment_id delivery_id event_id review_id case_id notification_id setting_key'.split()))
LOCK_KEY = 219419


def fail(message, status=400):
    raise HTTPException(status, detail=message)


def require(ok, message, status=400):
    if not ok:
        fail(message, status)


def string(value, maximum=120, optional=False):
    require(isinstance(value, str), 'Expected text')
    value = value.strip()
    require((optional or bool(value)) and len(value) <= maximum, f'Text must be 1-{maximum} characters')
    return value


def integer(value, low=0, high=2147483647):
    require(type(value) is int and low <= value <= high, f'Expected integer {low}-{high}')
    return value


def money(value, low=Decimal('0')):
    try:
        result = Decimal(str(value))
        require(result.is_finite() and low <= result < Decimal('100000000') and result == result.quantize(Decimal('.01')), 'Invalid amount')
        return result
    except (InvalidOperation, ValueError):
        fail('Invalid amount')


def utcnow():
    return datetime.utcnow()


class Repository:
    def __init__(self):
        self.metadata = MetaData(schema='public')
        self.guard = Lock()

    def tables(self, connection):
        with self.guard:
            if not self.metadata.tables:
                self.metadata.reflect(bind=connection, only=TABLES)
        tables = {name: self.metadata.tables['public.' + name] for name in TABLES}
        count = sum(len(t.c) for t in tables.values())
        base_count = count - int('original_price' in tables['products'].c)
        extension = {'address_label','address_parts','is_default_dispatch'}
        migrated = extension.issubset(tables['addresses'].c.keys()) and 'dispatch_address_snapshot' in tables['orders'].c
        require(base_count in (129,133)
                and 'image_url' in tables['products'].c
                and 'region' in tables['users'].c
                and 'password_encoded' in tables['users'].c
                and 'full_address' in tables['addresses'].c
                and 'shipping_address_snapshot' in tables['orders'].c,
                'Database schema requires 129 base fields including Users.region and Products.image_url. Apply supabase/migrations/004_seller_region.sql and 005_product_image_url.sql as needed, then restart the API.', 503)
        require((base_count == 129 and not (extension & set(tables['addresses'].c.keys())) and 'dispatch_address_snapshot' not in tables['orders'].c) or (base_count == 133 and migrated), 'Unexpected database field layout; check migration 006_address_preferences.sql',503)
        return tables


class Unit:
    def __init__(self, connection, tables):
        self.c, self.t = connection, tables

    def rows(self, table, **filters):
        q = select(self.t[table])
        for key, value in filters.items():
            q = q.where(self.t[table].c[key] == value)
        return [dict(r) for r in self.c.execute(q).mappings()]

    def snapshot_rows(self):
        """Read all state tables in one statement, retaining native SQL types.

        Each aggregate is ordered by the same unique primary key, so the
        positional arrays remain aligned, including NULL fields. The query
        runs on the current transaction/connection, including uncommitted
        writes by this request. No shared cache or permission bypass.
        """
        blocks, columns, layout = [], [], []
        for name, table in self.t.items():
            fields = list(table.c)
            key = table.c[PK[name]]
            block = select(*(array_agg(aggregate_order_by(col, key)).label(col.key)
                             for col in fields)).subquery('snapshot_' + name)
            blocks.append(block)
            columns.extend(block.c)
            layout.append((name, [col.key for col in fields]))
        source = blocks[0]
        for block in blocks[1:]:
            source = source.join(block, true())
        row = self.c.execute(select(*columns).select_from(source)).one()
        result, offset = {}, 0
        for name, keys in layout:
            arrays = row[offset:offset + len(keys)]
            offset += len(keys)
            result[name] = [dict(zip(keys, values)) for values in zip(*(a or [] for a in arrays), strict=True)]
        return result

    def one(self, table, identity, lock=False):
        q = select(self.t[table]).where(self.t[table].c[PK[table]] == identity)
        if lock:
            q = q.with_for_update()
        row = self.c.execute(q).mappings().first()
        require(row is not None, 'Record not found', 404)
        return dict(row)

    def put(self, table, identity, **values):
        self.c.execute(self.t[table].update().where(self.t[table].c[PK[table]] == identity).values(**values))

    def delete(self, table, identity):
        self.c.execute(self.t[table].delete().where(self.t[table].c[PK[table]] == identity))

    def identifier(self, table):
        prefix = 'CLR' if table == 'revision' else PREFIX[table]
        # Sequence names are constants, never user input. Migration 003 creates them.
        value = self.c.execute(text("SELECT nextval('public.sl_" + prefix.lower() + "_seq')")).scalar_one()
        require(value <= 9999, f'{prefix} identifier capacity exhausted', 409)
        return prefix + f'{value:04d}'

    def add(self, table, **values):
        if table in PREFIX and PK[table] not in values:
            values[PK[table]] = self.identifier(table)
        self.c.execute(self.t[table].insert().values(**values))
        return values

    def lock(self):
        # One shared transaction lock serializes prototype business writes across
        # local and Render processes. Database constraints remain authoritative.
        self.c.execute(text('SELECT pg_advisory_xact_lock(:key)'), {'key': LOCK_KEY})

    def setting(self, key):
        return Decimal(self.one('platformsettings', key)['setting_value'])

    def notify(self, recipient, key, message):
        if not self.rows('notifications', recipient_id=recipient, event_key=key):
            self.add('notifications', recipient_id=recipient, event_key=key,
                     message=string(message,120), created_at=utcnow(), read_at=None)

    def stock(self, product, **changes):
        p = dict(product, **changes)
        p['product_status'] = ('UNAVAILABLE' if not p['listing_enabled'] else 'SOLD' if p['on_hand_qty'] == 0
                               else 'AVAILABLE' if p['on_hand_qty'] > p['reserved_qty'] else 'RESERVED')
        self.put('products', p['product_id'], **changes)
        return p
