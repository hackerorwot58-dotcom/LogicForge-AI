import pytest
from fastapi.testclient import TestClient

from app.main import DEMO_LEARNER_ID, LOOP_TOPIC_ID, create_app


@pytest.fixture()
def client(tmp_path):
    database = tmp_path / "logicforge-test.db"
    app = create_app(f"sqlite:///{database.as_posix()}")
    with TestClient(app) as test_client:
        yield test_client


def add_evidence(client, kind, correct=None, level=None):
    payload = {"kind": kind}
    if correct is not None:
        payload["correct"] = correct
    if level is not None:
        payload["level"] = level
    return client.post(
        f"/api/v1/learners/{DEMO_LEARNER_ID}/topics/{LOOP_TOPIC_ID}/evidence",
        json=payload,
    )


def test_seeded_demo_starts_studied_state_empty_and_level_two_locked(client):
    response = client.get("/api/v1/demo")

    assert response.status_code == 200
    body = response.json()
    assert body["topic"]["state"] == "not studied"
    assert body["levels"][0]["unlocked"] is True
    assert body["levels"][1]["unlocked"] is False
    assert body["evidence"] == []


def test_lesson_completion_does_not_count_as_understanding(client):
    response = add_evidence(client, "lesson_studied")

    assert response.status_code == 201
    assert response.json()["topic"]["state"] == "studied"
    assert response.json()["levels"][1]["unlocked"] is False


def test_correct_prediction_and_application_are_required_for_understood(client):
    add_evidence(client, "lesson_studied")
    add_evidence(client, "prediction", correct=True)
    response = add_evidence(client, "application", correct=True)

    assert response.status_code == 201
    assert response.json()["topic"]["state"] == "understood"
    assert response.json()["levels"][1]["unlocked"] is False


def test_recall_requires_studied_topic_and_failed_recall_needs_revision(client):
    blocked = add_evidence(client, "recall", correct=True)
    assert blocked.status_code == 409

    add_evidence(client, "lesson_studied")
    failed = add_evidence(client, "recall", correct=False)

    assert failed.status_code == 201
    assert failed.json()["topic"]["state"] == "needs revision"
    assert failed.json()["levels"][1]["unlocked"] is False


def test_level_one_unlock_requires_evidence_recall_and_assessment(client):
    add_evidence(client, "lesson_studied")
    add_evidence(client, "prediction", correct=True)
    add_evidence(client, "application", correct=True)
    add_evidence(client, "recall", correct=True)

    unlocked = add_evidence(
        client, "level_assessment", correct=True, level=1
    )

    assert unlocked.status_code == 201
    assert unlocked.json()["topic"]["state"] == "retained"
    assert unlocked.json()["levels"][1]["unlocked"] is True


def test_hacker_world_challenge_and_assessment_unlock_developer_world(client):
    add_evidence(client, "lesson_studied")
    add_evidence(client, "prediction", correct=True)
    add_evidence(client, "application", correct=True)
    add_evidence(client, "recall", correct=True)
    add_evidence(client, "level_assessment", correct=True, level=1)

    not_active = add_evidence(client, "level_challenge", correct=True, level=2)
    assert not_active.status_code == 409

    client.post(f"/api/v1/learners/{DEMO_LEARNER_ID}/levels/2/activate")
    challenge = add_evidence(client, "level_challenge", correct=True, level=2)
    assert challenge.status_code == 201

    assessment = add_evidence(
        client, "level_assessment", correct=True, level=2
    )
    assert assessment.status_code == 201
    assert assessment.json()["levels"][2]["unlocked"] is True


def test_locked_level_cannot_be_activated(client):
    response = client.post(f"/api/v1/learners/{DEMO_LEARNER_ID}/levels/3/activate")

    assert response.status_code == 409


def test_fixed_trace_documents_no_user_code_execution(client):
    response = client.get(f"/api/v1/topics/{LOOP_TOPIC_ID}/trace")

    assert response.status_code == 200
    body = response.json()
    assert body["executed_user_code"] is False
    assert body["frames"][-2]["x"] == 11
    assert body["frames"][-2]["output"] == [7, 9, 11]
