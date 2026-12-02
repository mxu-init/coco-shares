import re
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, UserRole
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.models.app_user_model import AppUser
from app.models.document_model import Document
from app.models.meeting_model import Meeting
from app.repositories import document_repository, meeting_repository
from app.services import file_storage_service

MEETING_NOT_FOUND_MESSAGE = "Junta no encontrada"
DOCUMENT_NOT_FOUND_MESSAGE = "Documento no encontrado"
FILE_NOT_FOUND_MESSAGE = "Archivo no encontrado"
DRAFT_VIEWER_ROLES = (UserRole.MANAGER, UserRole.ADMIN)
INVALID_FILE_NAME_CHARACTERS = re.compile(r'[\\/:*?"<>|\r\n]+')
DEFAULT_DOWNLOAD_NAME = "documento"


@dataclass(frozen=True)
class DocumentFile:
    path: Path
    download_name: str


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


def ensure_meeting_exists(db: Session, meeting_id: int) -> None:
    if not meeting_repository.exists(db, meeting_id):
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)


def build_meeting_folder(meeting_id: int) -> str:
    return f"meetings/{meeting_id}"


def list_meeting_documents(db: Session, meeting_id: int, viewer: AppUser) -> list[Document]:
    meeting = find_meeting(db, meeting_id)
    ensure_can_view_documents(meeting, viewer)
    return document_repository.find_by_meeting(db, meeting_id)


def get_document_file(db: Session, document_id: int, viewer: AppUser) -> DocumentFile:
    document = document_repository.find_by_id(db, document_id)
    if document is None:
        raise NotFoundError(DOCUMENT_NOT_FOUND_MESSAGE)
    ensure_can_view_documents(document.meeting, viewer)
    file_path = file_storage_service.resolve_upload_path(document.file_path)
    if not file_path.is_file():
        raise NotFoundError(FILE_NOT_FOUND_MESSAGE)
    return DocumentFile(path=file_path, download_name=build_download_name(document.title))


def find_meeting(db: Session, meeting_id: int) -> Meeting:
    meeting = meeting_repository.find_by_id(db, meeting_id)
    if meeting is None:
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)
    return meeting


def ensure_can_view_documents(meeting: Meeting, viewer: AppUser) -> None:
    if meeting.status == MeetingStatus.PUBLISHED or viewer.role in DRAFT_VIEWER_ROLES:
        return
    raise PermissionDeniedError()


def build_download_name(title: str) -> str:
    safe_title = INVALID_FILE_NAME_CHARACTERS.sub("_", title).strip()
    return f"{safe_title or DEFAULT_DOWNLOAD_NAME}{file_storage_service.PDF_EXTENSION}"