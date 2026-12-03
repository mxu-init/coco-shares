from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.representation_form_model import RepresentationForm
from app.models.shareholder_model import Shareholder


def find_by_meeting_and_shareholder(db: Session, meeting_id: int, shareholder_id: int) -> RepresentationForm | None:
    stmt = select(RepresentationForm).where(
        RepresentationForm.meeting_id == meeting_id,
        RepresentationForm.shareholder_id == shareholder_id,
    )
    return db.scalar(stmt)


def find_by_meeting(db: Session, meeting_id: int) -> list[RepresentationForm]:
    stmt = (
        select(RepresentationForm)
        .where(RepresentationForm.meeting_id == meeting_id)
        .options(selectinload(RepresentationForm.shareholder).selectinload(Shareholder.user))
        .order_by(RepresentationForm.sent_at.desc(), RepresentationForm.id.desc())
    )
    return list(db.scalars(stmt))


def save(db: Session, representation_form: RepresentationForm) -> RepresentationForm:
    db.add(representation_form)
    db.commit()
    db.refresh(representation_form)
    return representation_form
