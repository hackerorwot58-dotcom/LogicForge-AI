import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.models import Base


BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / ".env")


def configured_database_url() -> str | URL:
    configured = os.getenv("DATABASE_URL")
    if configured:
        return configured
    database_path = BACKEND_DIR / "data" / "logicforge.db"
    database_path.parent.mkdir(parents=True, exist_ok=True)
    return URL.create("sqlite", database=str(database_path))


def create_database_engine(database_url: str | URL | None = None) -> Engine:
    url = database_url or configured_database_url()
    options: dict[str, object] = {"pool_pre_ping": True}

    if getattr(url, "get_backend_name", lambda: "")() == "sqlite" or (
        isinstance(url, str) and url.startswith("sqlite")
    ):
        options["connect_args"] = {"check_same_thread": False}
        rendered_url = URL.create("sqlite", database="") if url == "sqlite://" else url
        url_text = str(rendered_url)
        if url_text in {"sqlite://", "sqlite:///:memory:"}:
            options["poolclass"] = StaticPool

    engine = create_engine(url, **options)

    if engine.dialect.name == "sqlite":
        @event.listens_for(engine, "connect")
        def enable_foreign_keys(connection, _record):
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


def make_session_factory(engine: Engine) -> sessionmaker[Session]:
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def initialize_schema(engine: Engine) -> None:
    Base.metadata.create_all(bind=engine)
