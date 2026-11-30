from contextlib import asynccontextmanager
import os
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import (
    create_database_engine,
    initialize_schema,
    make_session_factory,
)
from app.models import EvidenceEvent, Learner, LevelProgress, Topic, TopicProgress, utc_now
from app.uve import get_level_progress, level_summary, topic_state, update_sequential_unlocks


DEMO_LEARNER_ID = "00000000-0000-0000-0000-000000000001"
LOOP_TOPIC_ID = "python-loops"

TRACE = [
    {"line": 1, "x": 5, "i": None, "output": [], "label": "Start with x = 5"},
    {"line": 2, "x": 5, "i": 0, "output": [], "label": "Iteration 1 begins"},
    {"line": 3, "x": 7, "i": 0, "output": [], "label": "Add 2 to x"},
    {"line": 4, "x": 7, "i": 0, "output": [7], "label": "Print 7"},
    {"line": 2, "x": 7, "i": 1, "output": [7], "label": "Iteration 2 begins"},
    {"line": 3, "x": 9, "i": 1, "output": [7], "label": "Add 2 to x"},
    {"line": 4, "x": 9, "i": 1, "output": [7, 9], "label": "Print 9"},
    {"line": 2, "x": 9, "i": 2, "output": [7, 9], "label": "Iteration 3 begins"},
    {"line": 3, "x": 11, "i": 2, "output": [7, 9], "label": "Add 2 to x"},
    {"line": 4, "x": 11, "i": 2, "output": [7, 9, 11], "label": "Print 11"},
    {"line": 2, "x": 11, "i": None, "output": [7, 9, 11], "label": "Loop ends"},
]


class EvidenceRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: str
    correct: bool | None = None
    level: int | None = None


def seed_demo(session: Session) -> None:
    if session.get(Learner, DEMO_LEARNER_ID) is None:
        session.add(
            Learner(id=DEMO_LEARNER_ID, display_name="Demo Learner", active_level=1)
        )
    if session.get(Topic, LOOP_TOPIC_ID) is None:
        session.add(Topic(id=LOOP_TOPIC_ID, title="Loops & repetition"))
    session.flush()
    for level in (1, 2, 3):
        get_level_progress(session, DEMO_LEARNER_ID, level)
    session.commit()


def serialize_progress(
    session: Session, learner: Learner, topic: Topic, progress: TopicProgress | None
) -> dict:
    events = session.scalars(
        select(EvidenceEvent)
        .where(
            EvidenceEvent.learner_id == learner.id,
            EvidenceEvent.topic_id == topic.id,
        )
        .order_by(EvidenceEvent.created_at.desc())
        .limit(30)
    ).all()
    created_at = (
        progress.studied_at.isoformat()
        if progress and progress.studied_at
        else None
    )
    return {
        "learner": {
            "id": learner.id,
            "display_name": learner.display_name,
            "active_level": learner.active_level,
        },
        "topic": {
            "id": topic.id,
            "title": topic.title,
            "state": topic_state(progress),
            "studied": bool(progress and progress.studied),
            "studied_at": created_at,
            "correct_predictions": progress.correct_predictions if progress else 0,
            "successful_applications": progress.successful_applications if progress else 0,
            "successful_explanations": progress.successful_explanations if progress else 0,
            "recall_attempts": progress.recall_attempts if progress else 0,
            "successful_recalls": progress.successful_recalls if progress else 0,
            "failed_attempts": progress.failed_attempts if progress else 0,
            "needs_revision": bool(progress and progress.needs_revision),
        },
        "levels": level_summary(session, learner),
        "evidence": [
            {
                "id": event.id,
                "kind": event.kind,
                "correct": event.correct,
                "level": event.level,
                "created_at": event.created_at.isoformat(),
            }
            for event in events
        ],
    }


def create_app(database_url: str | None = None) -> FastAPI:
    engine = create_database_engine(database_url)
    session_factory = make_session_factory(engine)

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        initialize_schema(engine)
        with session_factory() as session:
            seed_demo(session)
        yield
        engine.dispose()

    app = FastAPI(
        title="LogicForge AI Learning API",
        version="0.1.0",
        description=(
            "Prototype UVE and level-progression API. It never executes learner code."
        ),
        lifespan=lifespan,
    )
    origins = [
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000",
        ).split(",")
        if origin.strip()
    ]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    def get_db():
        with session_factory() as session:
            yield session

    def require_learner(session: Session, learner_id: str) -> Learner:
        learner = session.get(Learner, learner_id)
        if learner is None:
            raise HTTPException(status_code=404, detail="Learner not found")
        return learner

    def require_topic(session: Session, topic_id: str) -> Topic:
        topic = session.get(Topic, topic_id)
        if topic is None:
            raise HTTPException(status_code=404, detail="Topic not found")
        return topic

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/api/v1/demo")
    def demo_profile(db: Session = Depends(get_db)):
        learner = require_learner(db, DEMO_LEARNER_ID)
        topic = require_topic(db, LOOP_TOPIC_ID)
        progress = db.get(TopicProgress, (learner.id, topic.id))
        return serialize_progress(db, learner, topic, progress)

    @app.get("/api/v1/learners/{learner_id}/progress")
    def learner_progress(learner_id: str, db: Session = Depends(get_db)):
        learner = require_learner(db, learner_id)
        topic = require_topic(db, LOOP_TOPIC_ID)
        progress = db.get(TopicProgress, (learner.id, topic.id))
        return serialize_progress(db, learner, topic, progress)

    @app.post(
        "/api/v1/learners/{learner_id}/topics/{topic_id}/evidence",
        status_code=status.HTTP_201_CREATED,
    )
    def record_evidence(
        learner_id: str,
        topic_id: str,
        payload: EvidenceRequest,
        db: Session = Depends(get_db),
    ):
        learner = require_learner(db, learner_id)
        topic = require_topic(db, topic_id)
        valid_kinds = {
            "lesson_studied",
            "prediction",
            "application",
            "explanation",
            "recall",
            "level_assessment",
            "level_challenge",
        }
        if payload.kind not in valid_kinds:
            raise HTTPException(status_code=422, detail="Unsupported evidence kind")

        level_kind = payload.kind in {"level_assessment", "level_challenge"}
        correct_kind = payload.kind in {
            "prediction", "application", "explanation", "recall",
            "level_assessment", "level_challenge",
        }
        if correct_kind != (payload.correct is not None):
            raise HTTPException(
                status_code=422,
                detail="This evidence kind requires a correct boolean value",
            )
        if level_kind:
            if payload.level not in (1, 2):
                raise HTTPException(status_code=422, detail="Level must be 1 or 2")
        elif payload.level is not None:
            raise HTTPException(
                status_code=422, detail="Level is only valid for level assessments"
            )

        progress = db.get(TopicProgress, (learner.id, topic.id))
        if progress is None:
            progress = TopicProgress(learner_id=learner.id, topic_id=topic.id)
            db.add(progress)
            db.flush()

        if payload.kind == "recall" and not progress.studied:
            raise HTTPException(
                status_code=409, detail="Recall is available only for studied topics"
            )

        level_two = get_level_progress(db, learner.id, 2)
        if payload.kind == "level_assessment":
            level_progress = get_level_progress(db, learner.id, payload.level)
            if not level_progress.unlocked:
                raise HTTPException(status_code=409, detail="Level is locked")
            if payload.level == 1 and not (
                progress.studied
                and progress.correct_predictions > 0
                and (
                    progress.successful_applications > 0
                    or progress.successful_explanations > 0
                )
                and progress.successful_recalls > 0
            ):
                raise HTTPException(
                    status_code=409,
                    detail="Level 1 assessment requires study, understanding, and recall evidence",
                )
            if payload.level == 2 and not level_two.challenge_passed:
                raise HTTPException(
                    status_code=409,
                    detail="Complete the Hacker World challenge before its assessment",
                )
        if payload.kind == "level_challenge":
            if payload.level != 2 or not level_two.unlocked:
                raise HTTPException(status_code=409, detail="Hacker World is locked")
            if learner.active_level != 2:
                raise HTTPException(
                    status_code=409, detail="Activate Hacker World before its challenge"
                )

        event = EvidenceEvent(
            id=str(uuid4()),
            learner_id=learner.id,
            topic_id=topic.id,
            kind=payload.kind,
            correct=payload.correct,
            level=payload.level,
            created_at=utc_now(),
        )
        db.add(event)

        if payload.kind == "lesson_studied":
            progress.studied = True
            progress.studied_at = event.created_at
        elif payload.kind == "prediction":
            if payload.correct:
                progress.correct_predictions += 1
            else:
                progress.failed_attempts += 1
        elif payload.kind == "application":
            if payload.correct:
                progress.successful_applications += 1
            else:
                progress.failed_attempts += 1
        elif payload.kind == "explanation":
            if payload.correct:
                progress.successful_explanations += 1
            else:
                progress.failed_attempts += 1
        elif payload.kind == "recall":
            progress.recall_attempts += 1
            if payload.correct:
                progress.successful_recalls += 1
                progress.needs_revision = False
            else:
                progress.failed_attempts += 1
                progress.needs_revision = True

        if progress.failed_attempts >= 2 and payload.kind in {
            "prediction", "application", "explanation"
        }:
            progress.needs_revision = True

        if payload.kind == "level_assessment" and payload.correct:
            get_level_progress(db, learner.id, payload.level).assessment_passed = True
        elif payload.kind == "level_challenge" and payload.correct:
            get_level_progress(db, learner.id, 2).challenge_passed = True

        update_sequential_unlocks(db, learner, progress)
        db.commit()
        db.refresh(progress)
        return serialize_progress(db, learner, topic, progress)

    @app.post("/api/v1/learners/{learner_id}/levels/{level}/activate")
    def activate_level(
        learner_id: str, level: int, db: Session = Depends(get_db)
    ):
        if level not in (1, 2, 3):
            raise HTTPException(status_code=422, detail="Level must be 1, 2, or 3")
        learner = require_learner(db, learner_id)
        level_progress = get_level_progress(db, learner.id, level)
        if not level_progress.unlocked:
            raise HTTPException(status_code=409, detail="Level is locked")
        learner.active_level = level
        db.commit()
        db.refresh(learner)
        topic = require_topic(db, LOOP_TOPIC_ID)
        progress = db.get(TopicProgress, (learner.id, topic.id))
        return serialize_progress(db, learner, topic, progress)

    @app.get("/api/v1/topics/{topic_id}/trace")
    def get_trace(topic_id: str, db: Session = Depends(get_db)):
        require_topic(db, topic_id)
        return {
            "topic_id": topic_id,
            "mode": "fixed-deterministic-trace",
            "supported_subset": [
                "assignment to x",
                "for i in range(3)",
                "integer addition by 2",
                "print(x)",
            ],
            "executed_user_code": False,
            "frames": TRACE,
        }

    app.state.engine = engine
    app.state.session_factory = session_factory
    app.state.database_url = database_url
    return app


app = create_app()
