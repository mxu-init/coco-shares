from datetime import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.enums import MeetingStatus
from app.models.meeting_call_model import MeetingCall
from app.models.meeting_model import Meeting
from app.models.representation_form_model import RepresentationForm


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


def add(db: Session, meeting: Meeting) -> Meeting:
    db.add(meeting)
    db.commit()
    db.refresh(meeting)
    return meeting


def find_by_id(db: Session, meeting_id: int) -> Meeting | None:
    return db.get(Meeting, meeting_id)


def save(db: Session, meeting: Meeting) -> Meeting:
    db.commit()
    db.refresh(meeting)
    return meeting


def has_representation_forms(db: Session, meeting_id: int) -> bool:
    stmt = select(RepresentationForm.id).where(RepresentationForm.meeting_id == meeting_id).limit(1)
    return db.scalar(stmt) is not None


def find_all(db: Session) -> list[Meeting]:
    stmt = select(Meeting).options(selectinload(Meeting.calls)).order_by(Meeting.created_at.desc(), Meeting.id.desc())
    return list(db.scalars(stmt))
