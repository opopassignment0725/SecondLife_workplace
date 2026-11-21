from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import sessionmaker

from app.config import Settings


def build_engine(settings: Settings) -> Engine | None:
    url = settings.database_url.get_secret_value()
    if not url:
        return None
    connect_args = {"connect_timeout": 10, "sslmode": settings.db_sslmode}
    if settings.db_sslrootcert:
        connect_args["sslrootcert"] = settings.db_sslrootcert
    return create_engine(
        url,
        pool_size=settings.db_pool_size,
        max_overflow=settings.db_max_overflow,
        pool_timeout=15,
        pool_pre_ping=True,
        isolation_level="READ COMMITTED",
        connect_args=connect_args,
        echo=False,
        hide_parameters=True,
    )


def build_session_factory(engine: Engine):
    # One session per request or business transaction; never a shared global Session.
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
