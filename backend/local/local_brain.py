"""Run from any working directory; only local/.env and process env are used."""
import os
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from app.config import Settings
from app.application import create_app


class LocalSettings(Settings):
    enable_simulated_payments: bool = True
    enable_background_jobs: bool = True


def settings():
    return LocalSettings(_env_file=Path(__file__).with_name('.env'), app_env='development')


if __name__=='__main__':
    import uvicorn
    config=settings()
    if not config.database_url.get_secret_value():
        raise SystemExit('Set DATABASE_URL in backend/local/.env or the current environment.')
    uvicorn.run(create_app(config),host='127.0.0.1',port=int(os.environ.get('LOCAL_PORT','8000')),workers=1)
