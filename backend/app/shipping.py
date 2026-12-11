"""Simulated logistics: persisted deadlines, not real courier integration."""
from datetime import datetime, timedelta
import random
from decimal import Decimal

COURIERS = ('J&T Express', 'Pos Laju', 'DHL Express', 'DHL eCommerce',
            'Ninja Van', 'GDEX', 'City-Link Express', 'Skynet', 'SPX Express',
            'ABX Express (KEX)', 'FedEx', 'UPS', 'Lalamove')


# SL_SETTINGS_DELIVERY_RANGE_V1
MAX_DELIVERY_SECONDS = 7 * 86400


# SL_DELIVERY_TWO_RANGES_V2
STAGE_KEYS = ('delivery_ship_min_seconds', 'delivery_ship_max_seconds',
              'delivery_transit_min_seconds', 'delivery_transit_max_seconds')


# SL_DELIVERY_DAYS_FIX_V3
MAX_STAGE_SECONDS = 7 * 86400
MAX_STAGE_TOTAL_SECONDS = 2 * MAX_STAGE_SECONDS

def valid_stage_ranges(ranges):
    return (len(ranges) == 4 and all(type(x) is int for x in ranges)
            and 1 <= ranges[0] <= ranges[1] <= MAX_STAGE_SECONDS
            and 1 <= ranges[2] <= ranges[3] <= MAX_STAGE_SECONDS
            and 3 <= ranges[1] + ranges[3] <= MAX_STAGE_TOTAL_SECONDS)


def delivery_stage_ranges(settings):
    # Existing installations need no SQL migration. Derive initial ranges from
    # the previous total cap until an admin saves explicit stage settings.
    cap = max(3, int(settings['delivery_cooldown_seconds']))
    if not 3 <= cap <= MAX_STAGE_TOTAL_SECONDS:
        raise ValueError('Invalid total delivery cap')
    if all(k in settings for k in STAGE_KEYS):
        raw = [Decimal(str(settings[k])) for k in STAGE_KEYS]
        if all(v.is_finite() and v == int(v) for v in raw):
            ranges = tuple(int(v) for v in raw)
            if valid_stage_ranges(ranges) and ranges[1] + ranges[3] == cap:
                return ranges
    first = max(1, cap // 4, cap - MAX_STAGE_SECONDS)
    second = cap - first
    return (max(1, (first * 2 + 4) // 5), first,
            max(1, (second * 2 + 4) // 5), second)


def deadlines(now, demo=False, max_seconds=None, stage_ranges=None):
    if stage_ranges is not None:
        if not valid_stage_ranges(stage_ranges):
            raise ValueError('Invalid simulated delivery stage ranges')
        a, b, c, d = stage_ranges
        first_seconds = random.randint(a, b)
        transit_seconds = random.randint(c, d)
        return (now + timedelta(seconds=first_seconds),
                now + timedelta(seconds=first_seconds + transit_seconds))
    # Preserve the original helper contract for legacy callers. New shipments
    # always pass the platform setting, in both local and hosted modes.
    if max_seconds is None:
        first = now + timedelta(seconds=random.randint(3, 5) if demo else random.randint(600, 1800))
        eta = first + timedelta(seconds=random.randint(5, 15) if demo else random.randint(10800, 86400))
        return first, eta
    if type(max_seconds) is not int or not 3 <= max_seconds <= MAX_DELIVERY_SECONDS:
        raise ValueError('Maximum delivery time must be 3 seconds to 7 days')
    low = max(2, (max_seconds * 2 + 4) // 5)
    total = random.randint(low, max_seconds)
    # Both stages must have a positive length; total never exceeds the cap.
    first_seconds = random.randint(max(1, total // 4), min(total - 1, max(1, total * 35 // 100)))
    return now + timedelta(seconds=first_seconds), now + timedelta(seconds=total)


def eta_note(eta):
    return 'ETA:' + eta.isoformat(timespec='microseconds')


def parse_eta(remarks):
    if not isinstance(remarks, str) or not remarks.startswith('ETA:'):
        return None
    try:
        value = datetime.fromisoformat(remarks[4:])
        return value if value.tzinfo is None else None
    except ValueError:
        return None
