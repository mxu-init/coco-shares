from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import BYTES_PER_MEGABYTE, settings
from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.models.document_model import TITLE_MAX_LENGTH, Document
from app.schemas.document_schema import UploadedDocumentRead
from app.services import document_service

NON_BLANK_PATTERN = r"\S"
FILE_DESCRIPTION = f"Documento PDF de {settings.MAX_FILE_SIZE_BYTES // BYTES_PER_MEGABYTE} MB como máximo"

router = APIRouter(tags=["documents"])


@router.post(
    "/meetings/{meeting_id}/documents",
    response_model=UploadedDocumentRead,
    status_code=status.HTTP_201_CREATED,
)
def upload_document(
    meeting_id: int,
    title: Annotated[str, Form(max_length=TITLE_MAX_LENGTH, pattern=NON_BLANK_PATTERN)],
    file: Annotated[UploadFile, File(description=FILE_DESCRIPTION)],
    uploader: AppUser = Depends(require_roles(UserRole.MANAGER, UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> Document:
    return document_service.upload_document(db, meeting_id, title, file.file, uploader)


@router.delete(
    "/documents/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.MANAGER, UserRole.ADMIN))],
)
def delete_document(document_id: int, db: Session = Depends(get_db)) -> None:
    document_service.delete_document(db, document_id)
