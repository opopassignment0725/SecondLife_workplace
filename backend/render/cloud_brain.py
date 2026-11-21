"""Render entry point. Configuration comes exclusively from environment variables."""
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.application import create_app
from app.config import Settings


def create_render_app():
    settings = Settings(_env_file=None, app_env="production")
    # A stable, operator-provided key preserves sessions across cloud restarts.
    secret = os.environ.get("AUTH_SECRET", "")
    if len(secret) < 32:
        raise ValueError("Render requires AUTH_SECRET with at least 32 characters")
    application = create_app(settings)
    from app.frontend import install_frontend
    install_frontend(application, Path(__file__).resolve().parents[2] / 'workplace/mockups/SecondLife_Unified/dist')
    return application


def main():
    import uvicorn

    try:
        port = int(os.environ.get("PORT", "10000"))
        if not 1 <= port <= 65535:
            raise ValueError()
    except ValueError:
        raise SystemExit("PORT must be an integer between 1 and 65535") from None
    # Construct before starting so configuration errors fail deployment promptly.
    application = create_render_app()
    uvicorn.run(application, host="0.0.0.0", port=port, workers=1, reload=False)


if __name__ == "__main__":
    main()
