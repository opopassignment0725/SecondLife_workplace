"""Apply only the additive region migration to an independently configured test DB."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dotenv import dotenv_values
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from local_brain import settings

root = Path(__file__).resolve().parents[2]

def identity(value):
    url = make_url(value)
    return (url.host, url.port, url.username, url.database)

def main():
    config = settings()
    target = config.database_url.get_secret_value()
    original = root.parent / 'AMCS2194_SecondLife' / 'backend'
    sources = [original / 'local' / '.env', original / '.env']
    stable = [dotenv_values(p).get('DATABASE_URL') for p in sources if p.exists()]
    stable = [value for value in stable if value]
    if not stable or any(identity(target) == identity(value) for value in stable):
        print('BLOCKED: independent test database identity could not be established.')
        return 1
    engine = create_engine(target, connect_args={'sslmode': config.db_sslmode, 'connect_timeout': 5})
    try:
        with engine.begin() as connection:
            connection.execute(text("SET LOCAL lock_timeout = '5s'"))
            connection.execute(text("SET LOCAL statement_timeout = '15s'"))
            connection.execute(text('ALTER TABLE public.users ADD COLUMN IF NOT EXISTS region varchar(120)'))
            connection.execute(text("""DO $$ BEGIN
              IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='chk_users_region' AND conrelid='public.users'::regclass) THEN
                ALTER TABLE public.users ADD CONSTRAINT chk_users_region CHECK (region IS NULL OR length(trim(region)) BETWEEN 2 AND 120);
              END IF;
            END $$"""))
            count = connection.execute(text("SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='region' AND character_maximum_length=120")).scalar_one()
            assert count == 1
        print('PASS: independent test database region migration committed. Restart backend.')
        return 0
    except Exception as exc:
        print('BLOCKED: migration not confirmed; error type:', type(exc).__name__)
        return 1
    finally:
        engine.dispose()

if __name__ == '__main__':
    raise SystemExit(main())
