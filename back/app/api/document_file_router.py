from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.services import document_service

PDF_MEDIA_TYPE = "application/pdf"
PRIVATE_FILE_HEADERS = {"Cache-Control": "private, no-store"}

router = APIRouter(prefix="/documents", tags=["documents"])


@router.get("/{document_id}/file", response_class=FileResponse)
def download_document(
    document_id: int,
    viewer: AppUser = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER)),
    db: Session = Depends(get_db),
) -> FileResponse:
    document_file = document_service.get_document_file(db, document_id, viewer)
    return FileResponse(
        document_file.path,
        media_type=PDF_MEDIA_TYPE,
        filename=document_file.download_name,
        headers=PRIVATE_FILE_HEADERS,
    )