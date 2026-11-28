from contextlib import asynccontextmanager
from threading import Event, Thread
import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings
from app.database import build_engine, build_session_factory


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    engine = build_engine(settings)

    @asynccontextmanager
    async def lifespan(application: FastAPI):
        stop = Event()
        def work():
            from app.api import run_maintenance
            while not stop.is_set():
                try:
                    run_maintenance(application)
                except Exception:
                    logging.getLogger('secondlife.jobs').warning('Scheduled processing failed; check database configuration/migrations. Retrying.')
                stop.wait(5)
        worker = None
        if settings.enable_background_jobs and engine is not None:
            worker = Thread(target=work, daemon=True, name='secondlife-deadlines')
            worker.start()
        try:
            yield
        finally:
            stop.set()
            if worker:
                worker.join(timeout=12)
            if engine is not None:
                engine.dispose()

    application = FastAPI(
        title="SecondLife API",
        version="0.1.0",
        description="SecondLife authenticated marketplace API. Payments are explicitly simulated when enabled.",
        lifespan=lifespan,
    )
    application.state.engine = engine
    application.state.session_factory = build_session_factory(engine) if engine is not None else None
    from app.api import install
    install(application, settings)
    @application.exception_handler(RequestValidationError)
    async def validation_error(request, exc):
        # Validation responses must not echo credentials or submitted secrets.
        return JSONResponse(status_code=422, content={'detail': 'Invalid request fields or types.'})
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
    )

    @application.get("/health", tags=["Health"])
    def health():
        return {"status": "ok", "service": "secondlife-api"}

    @application.get("/ready", tags=["Health"])
    def ready(request: Request):
        db_engine = request.app.state.engine
        if db_engine is None:
            raise HTTPException(503, detail={
                "code": "DATABASE_NOT_CONFIGURED",
                "message": "Configure DATABASE_URL in the backend environment and restart the API.",
            })
        try:
            with db_engine.connect() as connection:
                connection.execute(text("SELECT 1"))
                request.app.state.repository.tables(connection)
        except SQLAlchemyError:
            # Never return the connection string or raw database exception to clients.
            raise HTTPException(503, detail={
                "code": "DATABASE_UNAVAILABLE", "message": "Database connection failed."
            }) from None
        return {"status": "ok", "database": "connected"}

    return application


