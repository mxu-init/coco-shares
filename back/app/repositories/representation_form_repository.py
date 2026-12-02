from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.representation_form_model import RepresentationForm


def find_by_meeting_and_shareholder(db: Session, meeting_id: int, shareholder_id: int) -> RepresentationForm | None:
    stmt = select(RepresentationForm).where(
        RepresentationForm.meeting_id == meeting_id,
        RepresentationForm.shareholder_id == shareholder_id,
    )
    return db.scalar(stmt)


def save(db: Session, representation_form: RepresentationForm) -> RepresentationForm:
    db.add(representation_form)
    db.commit()
    db.refresh(representation_form)
    return representation_form
