from typing import BinaryIO

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.app_user_model import AppUser
from app.models.document_model import Document
from app.repositories import document_repository, meeting_repository
from app.services import file_storage_service

MEETING_NOT_FOUND_MESSAGE = "Junta no encontrada"
DOCUMENT_NOT_FOUND_MESSAGE = "Documento no encontrado"


def upload_document(db: Session, meeting_id: int, title: str, file: BinaryIO, uploader: AppUser) -> Document:
    ensure_meeting_exists(db, meeting_id)
    file_path = file_storage_service.save_pdf(file, build_meeting_folder(meeting_id))
    document = Document(
        meeting_id=meeting_id,
        uploaded_by=uploader.id,
        title=title.strip(),
        file_path=file_path,
    )
    try:
        return document_repository.add(db, document)
    except SQLAlchemyError:
        db.rollback()
        file_storage_service.delete_file(file_path)
        raise


def delete_document(db: Session, document_id: int) -> None:
    document = get_document(db, document_id)
    document_repository.delete(db, document)
    file_storage_service.delete_file(document.file_path)


def get_document(db: Session, document_id: int) -> Document:
    document = document_repository.find_by_id(db, document_id)
    if document is None:
        raise NotFoundError(DOCUMENT_NOT_FOUND_MESSAGE)
    return document


def ensure_meeting_exists(db: Session, meeting_id: int) -> None:
    if not meeting_repository.exists(db, meeting_id):
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)


def build_meeting_folder(meeting_id: int) -> str:
    return f"meetings/{meeting_id}"
