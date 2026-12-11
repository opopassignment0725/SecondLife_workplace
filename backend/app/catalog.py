"""Canonical Apple variant catalogue using existing category and model rows.
No migration: the canonical key and variant live in ProductModels.model_description.
The listing's own short note stores optional battery health and its description.
"""
from pathlib import Path
import json
import re
from app.repository import require, integer, string, utcnow

CATALOG = json.loads((Path(__file__).with_name('catalog_data.json')).read_text(encoding='utf-8'))
MODELS = {m['id']: m for m in CATALOG['models']}
PREFIX = 'SL-CATALOG-v1:'
CONDITIONS = tuple(CATALOG['conditions'])


def variant(model_id, storage, color):
    require(isinstance(model_id,str) and model_id in MODELS,'Choose a supported model')
    m = MODELS[model_id]
    require(isinstance(storage,str) and storage in (m['storage'] or ['']),'Choose a valid storage capacity')
    require(isinstance(color,str) and color in (m['colors'] or ['']),'Choose a valid colour')
    require(not m.get('allowed') or color in m['allowed'].get(storage,[]),'This storage and colour combination is not available')
    spec = dict(model=model_id,storage=storage,color=color)
    key = PREFIX + json.dumps(spec,ensure_ascii=False,separators=(',',':'))
    title = ' · '.join(x for x in (m['name'],storage,color) if x)
    require(len(key)<=120 and len(title)<=120,'Catalogue variant too long')
    return m,key,title


def parse_variant(row):
    raw=row.get('model_description')
    if not isinstance(raw,str) or not raw.startswith(PREFIX):
        return None
    try:
        spec=json.loads(raw[len(PREFIX):]); m,key,title=variant(spec['model'],spec['storage'],spec['color'])
        if raw!=key or row.get('model_name')!=title or row.get('brand')!=m.get('brand','Apple'): return None
        return dict(spec,category=m['category'],series=m['series'],name=m['name'],screen=m['screen'])
    except (ValueError,TypeError,KeyError):
        return None
    except Exception as err:
        # Invalid legacy metadata should not break reads. Re-raise unexpected errors.
        from fastapi import HTTPException
        if isinstance(err,HTTPException): return None
        raise


def ensure_categories(u):
    existing={r['category_name']:r for r in u.rows('categories')}
    for name in CATALOG['categories']:
        if name not in existing:
            existing[name]=u.add('categories',category_name=name)
    return existing


def find_or_create_model(u,spec):
    require(isinstance(spec,dict),'Choose a model and specifications')
    m,key,title=variant(spec.get('model'),spec.get('storage',''),spec.get('color',''))
    existing=next((r for r in u.rows('categories',category_name=m['category'])),None)
    category=existing or u.add('categories',category_name=m['category'])
    matches=u.rows('productmodels',category_id=category['category_id'],model_description=key)
    for row in matches:
        if parse_variant(row): return row
    return u.add('productmodels',category_id=category['category_id'],brand=m.get('brand','Apple'),model_name=title,model_description=key,created_at=utcnow())


def listing_note(description,battery):
    description=string(description,120,True)
    if battery is None or battery=='':
        require(not description.startswith('[SL-BAT:'),'Invalid description prefix')
        return description
    health=integer(battery,0,100)
    note=f'[SL-BAT:{health}] '+description
    require(len(note)<=120,'Description must be shorter when battery health is included')
    return note


def parse_note(raw):
    note=raw or ''
    match=re.match(r'^\[SL-BAT:(100|[0-9]{1,2})\] (.*)$',note,flags=re.S)
    if match: return match[2],int(match[1])
    return note,None
