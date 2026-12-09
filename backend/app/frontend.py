"""Serve only built public assets and known workplace route prefixes."""
from pathlib import Path
from fastapi import HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


def install_frontend(app, directory: Path):
    directory = directory.resolve()
    index = directory / 'index.html'
    if not index.is_file() or not (directory / 'assets').is_dir():
        raise RuntimeError('Frontend build missing. Run backend/render/build.py before startup.')
    app.mount('/assets', StaticFiles(directory=directory / 'assets'), name='frontend-assets')

    @app.get('/', include_in_schema=False)
    def homepage():
        return FileResponse(index, headers={'Cache-Control': 'no-store'})

    # Registered after all APIs. Missing APIs/files remain 404, never HTML.
    @app.get('/{path:path}', include_in_schema=False)
    def frontend_page(path: str):
        if path != 'login' and path.split('/', 1)[0] not in {'buyer', 'seller', 'admin'}:
            raise HTTPException(404, 'Not found')
        return FileResponse(index, headers={'Cache-Control': 'no-store'})
