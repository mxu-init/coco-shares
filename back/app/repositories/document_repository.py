from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document_model import Document


def add(db: Session, document: Document) -> Document:
    db.add(document)
    db.commit()
    db.refresh(document)
    return document


def find_by_id(db: Session, document_id: int) -> Document | None:
    return db.get(Document, document_id)


def find_by_meeting(db: Session, meeting_id: int) -> list[Document]:
    stmt = select(Document).where(Document.meeting_id == meeting_id).order_by(Document.uploaded_at, Document.id)
    return list(db.scalars(stmt))


def delete(db: Session, document: Document) -> None:
    db.delete(document)
    db.commit()
