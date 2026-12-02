from sqlalchemy.orm import Session

from app.models.document_model import Document


def add(db: Session, document: Document) -> Document:
    db.add(document)
    db.commit()
    db.refresh(document)
    return document
