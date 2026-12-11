from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import BYTES_PER_MEGABYTE, settings
from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.models.audit_report_model import AUDITOR_NAME_MAX_LENGTH, AuditReport
from app.schemas.audit_report_schema import AuditReportRead
from app.services import audit_report_service
from app.services.audit_report_service import AuditReportChanges

MIN_FISCAL_YEAR = 1900
NON_BLANK_PATTERN = r"\S"
PDF_MEDIA_TYPE = "application/pdf"
PRIVATE_FILE_HEADERS = {"Cache-Control": "private, no-store"}
FILE_DESCRIPTION = f"Informe en PDF de {settings.MAX_FILE_SIZE_BYTES // BYTES_PER_MEGABYTE} MB como máximo"

FiscalYear = Annotated[int, Form(ge=MIN_FISCAL_YEAR)]
AuditorName = Annotated[str, Form(max_length=AUDITOR_NAME_MAX_LENGTH, pattern=NON_BLANK_PATTERN)]
OptionalFiscalYear = Annotated[int | None, Form(ge=MIN_FISCAL_YEAR)]
OptionalAuditorName = Annotated[str | None, Form(max_length=AUDITOR_NAME_MAX_LENGTH, pattern=NON_BLANK_PATTERN)]

router = APIRouter(prefix="/audit-reports", tags=["audit-reports"])


@router.get(
    "",
    response_model=list[AuditReportRead],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)
def list_audit_reports(db: Session = Depends(get_db)) -> list[AuditReport]:
    return audit_report_service.list_audit_reports(db)


@router.get(
    "/{audit_report_id}/file",
    response_class=FileResponse,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)
def download_audit_report(audit_report_id: int, db: Session = Depends(get_db)) -> FileResponse:
    audit_report_file = audit_report_service.get_audit_report_file(db, audit_report_id)
    return FileResponse(
        audit_report_file.path,
        media_type=PDF_MEDIA_TYPE,
        filename=audit_report_file.download_name,
        headers=PRIVATE_FILE_HEADERS,
    )


@router.post("", response_model=AuditReportRead, status_code=status.HTTP_201_CREATED)
def create_audit_report(
    fiscal_year: FiscalYear,
    auditor_name: AuditorName,
    file: Annotated[UploadFile, File(description=FILE_DESCRIPTION)],
    uploader: AppUser = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
    db: Session = Depends(get_db),
) -> AuditReport:
    return audit_report_service.create_audit_report(db, fiscal_year, auditor_name, file.file, uploader)


@router.patch("/{audit_report_id}", response_model=AuditReportRead)
def update_audit_report(
    audit_report_id: int,
    fiscal_year: OptionalFiscalYear = None,
    auditor_name: OptionalAuditorName = None,
    file: Annotated[UploadFile | None, File(description=FILE_DESCRIPTION)] = None,
    editor: AppUser = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
    db: Session = Depends(get_db),
) -> AuditReport:
    changes = AuditReportChanges(
        fiscal_year=fiscal_year,
        auditor_name=auditor_name,
        file=file.file if file else None,
    )
    return audit_report_service.update_audit_report(db, audit_report_id, changes, editor)


@router.delete(
    "/{audit_report_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def delete_audit_report(audit_report_id: int, db: Session = Depends(get_db)) -> None:
    audit_report_service.delete_audit_report(db, audit_report_id)
