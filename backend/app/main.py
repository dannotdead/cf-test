from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401
from app.api import router
from app.db import Base, make_engine, make_session_factory


def create_app() -> FastAPI:
    app = FastAPI(title="Сутки", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ],
        allow_methods=["*"],
        allow_headers=["*"],
    )
    engine = make_engine()
    Base.metadata.create_all(engine)
    app.state.SessionLocal = make_session_factory(engine)
    app.include_router(router, prefix="/api")
    return app


app = create_app()
