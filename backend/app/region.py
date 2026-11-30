"""Validate the public seller location while retaining a single Users.region column."""
from app.repository import require, string
STATES = ('Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Penang', 'Perak', 'Perlis', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'Kuala Lumpur', 'Labuan', 'Putrajaya')

def seller_region(value):
    text = string(value, 120).replace('\uFF0C', ',')
    parts = [part.strip() for part in text.split(',')]
    require(len(parts) == 2 and bool(parts[0]), 'Enter your city / area and select a state')
    state = next((s for s in STATES if s.lower() == parts[1].lower()), None)
    require(state is not None, 'Select a valid Malaysian state or federal territory')
    result = parts[0] + ', ' + state
    require(len(result) <= 120, 'City and state together must be 120 characters or fewer')
    return result
