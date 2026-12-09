from datetime import datetime

from sqlalchemy import Subquery, and_, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.enums import MeetingPhase, MeetingStatus
from app.models.meeting_call_model import MeetingCall
from app.models.meeting_model import Meeting
from app.models.representation_form_model import RepresentationForm


def build_last_call_subquery() -> Subquery:
    return (
        select(MeetingCall.meeting_id, func.max(MeetingCall.starts_at).label("last_starts_at"))
        .group_by(MeetingCall.meeting_id)
        .subquery()
    )


def find_current(db: Session, day_start: datetime) -> Meeting | None:
    last_call = build_last_call_subquery()
    stmt = (
        select(Meeting)
        .join(last_call, last_call.c.meeting_id == Meeting.id)
        .where(Meeting.status == MeetingStatus.PUBLISHED, last_call.c.last_starts_at >= day_start)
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


def find_by_phases(db: Session, phases: list[MeetingPhase], day_start: datetime) -> list[Meeting]:
    last_call = build_last_call_subquery()
    last_starts_at = last_call.c.last_starts_at
    is_published = Meeting.status == MeetingStatus.PUBLISHED
    phase_conditions = {
        MeetingPhase.DRAFT: or_(~is_published, last_starts_at.is_(None)),
        MeetingPhase.CURRENT: and_(is_published, last_starts_at >= day_start),
        MeetingPhase.HISTORIC: and_(is_published, last_starts_at < day_start),
    }
    stmt = (
        select(Meeting)
        .outerjoin(last_call, last_call.c.meeting_id == Meeting.id)
        .where(or_(*(phase_conditions[phase] for phase in phases)))
        .options(selectinload(Meeting.calls), selectinload(Meeting.documents))
        .order_by(last_starts_at.desc().nulls_last(), Meeting.id.desc())
    )
    return list(db.scalars(stmt))


def find_by_id(db: Session, meeting_id: int) -> Meeting | None:
    stmt = (
        select(Meeting)
        .where(Meeting.id == meeting_id)
        .options(selectinload(Meeting.calls), selectinload(Meeting.documents))
    )
    return db.scalar(stmt)


def save(db: Session, meeting: Meeting) -> Meeting:
    db.commit()
    db.refresh(meeting)
    return meeting


def has_representation_forms(db: Session, meeting_id: int) -> bool:
    stmt = select(RepresentationForm.id).where(RepresentationForm.meeting_id == meeting_id).limit(1)
    return db.scalar(stmt) is not None


def delete(db: Session, meeting: Meeting) -> None:
    db.delete(meeting)
    db.commit()
