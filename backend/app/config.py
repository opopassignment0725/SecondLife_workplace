from pathlib import Path
import secrets
from typing import Literal

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        hide_input_in_errors=True,
    )

    app_env: Literal["development", "production"] = "development"
    database_url: SecretStr = SecretStr("")
    cors_allowed_origins: list[str] = Field(default_factory=lambda: [
        "http://localhost:5173", "http://127.0.0.1:5173", "http://192.168.0.6:5173"
    ])
    db_pool_size: int = Field(default=3, ge=1, le=30)
    db_max_overflow: int = Field(default=2, ge=0, le=30)
    db_sslmode: Literal["require", "verify-full"] = "require"
    db_sslrootcert: str | None = None
    auth_secret: SecretStr = Field(default_factory=lambda: SecretStr(secrets.token_urlsafe(48)))
    enable_simulated_payments: bool = False
    enable_background_jobs: bool = False
    delivery_demo_mode: bool = False
    supabase_url: str = ''
    supabase_service_role_key: SecretStr = SecretStr('')

    @field_validator('supabase_url')
    @classmethod
    def validate_storage_url(cls, value: str) -> str:
        import re
        value = value.strip().rstrip('/')
        if value and not re.fullmatch(r'https://[a-z0-9]+\.supabase\.co', value):
            raise ValueError('SUPABASE_URL must be the HTTPS Supabase project URL')
        return value

    @field_validator("cors_allowed_origins")
    @classmethod
    def validate_origins(cls, origins: list[str]) -> list[str]:
        from urllib.parse import urlsplit
        for origin in origins:
            value = urlsplit(origin)
            if (value.scheme not in {"http", "https"} or not value.netloc
                    or value.path or value.query or value.fragment or value.username
                    or value.password or "*" in origin):
                raise ValueError("Use explicit http(s) origins without a trailing slash or path")
        return list(dict.fromkeys(origins))

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: SecretStr) -> SecretStr:
        if value.get_secret_value():
            try:
                url = make_url(value.get_secret_value())
                valid = url.drivername == "postgresql+psycopg" and bool(url.host)
            except Exception:
                valid = False
            if not valid:
                raise ValueError("DATABASE_URL must use postgresql+psycopg and a host")
        return value

    @model_validator(mode="after")
    def validate_environment(self):
        if self.app_env == "production" and self.delivery_demo_mode:
            raise ValueError("DELIVERY_DEMO_MODE is only permitted in development")
        if self.app_env == "production" and not self.database_url.get_secret_value():
            raise ValueError("Production requires DATABASE_URL")
        if self.db_sslmode == "verify-full" and not self.db_sslrootcert:
            raise ValueError("verify-full requires DB_SSLROOTCERT")
        return self
