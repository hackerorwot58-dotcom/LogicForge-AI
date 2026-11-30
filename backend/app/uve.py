from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Learner, LevelProgress, TopicProgress


def topic_state(progress: TopicProgress | None) -> str:
    if progress is None or not progress.studied:
        return "not studied"
    if progress.needs_revision:
        return "needs revision"
    if progress.successful_recalls:
        return "retained"
    if (
        progress.correct_predictions
        and (progress.successful_applications or progress.successful_explanations)
    ):
        return "understood"
    return "studied"


def get_level_progress(
    db: Session, learner_id: str, level: int
) -> LevelProgress:
    progress = db.get(LevelProgress, (learner_id, level))
    if progress is None:
        progress = LevelProgress(
            learner_id=learner_id,
            level=level,
            unlocked=(level == 1),
        )
        db.add(progress)
        db.flush()
    return progress


def update_sequential_unlocks(
    db: Session,
    learner: Learner,
    topic: TopicProgress | None,
) -> None:
    level_one = get_level_progress(db, learner.id, 1)
    level_two = get_level_progress(db, learner.id, 2)
    level_three = get_level_progress(db, learner.id, 3)

    level_one_requirements = bool(
        topic
        and topic.studied
        and topic.correct_predictions > 0
        and (topic.successful_applications > 0 or topic.successful_explanations > 0)
        and topic.successful_recalls > 0
        and level_one.assessment_passed
    )
    if level_one_requirements:
        level_one.completed = True
        level_two.unlocked = True

    if level_two.unlocked and level_two.challenge_passed and level_two.assessment_passed:
        level_two.completed = True
        level_three.unlocked = True


def level_summary(db: Session, learner: Learner) -> list[dict[str, object]]:
    levels = (
        db.scalars(
            select(LevelProgress)
            .where(LevelProgress.learner_id == learner.id)
            .order_by(LevelProgress.level)
        )
        .all()
    )
    by_level = {item.level: item for item in levels}
    result = []
    for level in (1, 2, 3):
        state = by_level.get(level)
        result.append(
            {
                "level": level,
                "unlocked": bool(state and state.unlocked) or level == 1,
                "completed": bool(state and state.completed),
                "active": learner.active_level == level,
                "challenge_passed": bool(state and state.challenge_passed),
                "assessment_passed": bool(state and state.assessment_passed),
            }
        )
    return result
