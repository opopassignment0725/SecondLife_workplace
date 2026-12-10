"""Simulated logistics: persisted deadlines, not real courier integration."""
from datetime import datetime, timedelta
import random

COURIERS = ('J&T Express', 'Pos Laju', 'DHL Express', 'DHL eCommerce',
            'Ninja Van', 'GDEX', 'City-Link Express', 'Skynet', 'SPX Express',
            'ABX Express (KEX)', 'FedEx', 'UPS', 'Lalamove')


def deadlines(now, demo=False):
    first = now + timedelta(seconds=random.randint(3, 5) if demo else random.randint(600, 1800))
    eta = first + timedelta(seconds=random.randint(5, 15) if demo else random.randint(10800, 86400))
    return first, eta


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
