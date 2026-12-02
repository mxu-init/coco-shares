from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.enums import MeetingStatus
from app.models.meeting_call_model import MeetingCall
from app.models.meeting_model import Meeting


def find_current(db: Session, now: datetime) -> Meeting | None:
    last_call = (
        select(MeetingCall.meeting_id, func.max(MeetingCall.starts_at).label("last_starts_at"))
        .group_by(MeetingCall.meeting_id)
        .subquery()
    )
    stmt = (
        select(Meeting)
        .join(last_call, last_call.c.meeting_id == Meeting.id)
        .where(Meeting.status == MeetingStatus.PUBLISHED, last_call.c.last_starts_at >= now)
        .options(selectinload(Meeting.calls), selectinload(Meeting.documents))
        .order_by(Meeting.published_at.desc())
        .limit(1)
    )
    return db.scalar(stmt)


def exists(db: Session, meeting_id: int) -> bool:
    return db.scalar(select(Meeting.id).where(Meeting.id == meeting_id)) is not None


def add(db: Session, meeting: Meeting) -> Meeting:
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


def find_all(db: Session) -> list[Meeting]:
    stmt = select(Meeting).options(selectinload(Meeting.calls))
    return list(db.scalars(stmt))


def find_by_id(db: Session, meeting_id: int) -> Meeting | None:
    stmt = (
        select(Meeting)
        .where(Meeting.id == meeting_id)
        .options(selectinload(Meeting.calls), selectinload(Meeting.documents))
    )
    return db.scalar(stmt)

