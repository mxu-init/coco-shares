from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import BinaryIO
from zoneinfo import ZoneInfo

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.exceptions import InvalidDataError, NotFoundError
from app.models.app_user_model import AppUser
from app.models.audit_report_model import AuditReport
from app.repositories import audit_report_repository
from app.services import file_storage_service

AUDIT_REPORTS_FOLDER = "audit_reports"
AUDIT_REPORT_NOT_FOUND_MESSAGE = "Informe de auditoría no encontrado"
FILE_NOT_FOUND_MESSAGE = "Archivo no encontrado"
FUTURE_FISCAL_YEAR_MESSAGE = "El ejercicio no puede ser posterior al año actual"
DOWNLOAD_NAME_PREFIX = "Informe de auditoría"


@dataclass(frozen=True)
class AuditReportFile:
    path: Path
    download_name: str


@dataclass(frozen=True)
class AuditReportChanges:
    fiscal_year: int | None = None
    auditor_name: str | None = None
    file: BinaryIO | None = None


def list_audit_reports(db: Session) -> list[AuditReport]:
    return audit_report_repository.list_all(db)


def create_audit_report(
    db: Session, fiscal_year: int, auditor_name: str, file: BinaryIO, uploader: AppUser
) -> AuditReport:
    ensure_fiscal_year_not_in_future(fiscal_year)
    file_path = file_storage_service.save_pdf(file, AUDIT_REPORTS_FOLDER)
    audit_report = AuditReport(
        fiscal_year=fiscal_year,
        auditor_name=auditor_name.strip(),
        file_path=file_path,
        uploaded_by=uploader.id,
    )
    try:
        return audit_report_repository.add(db, audit_report)
    except SQLAlchemyError:
        db.rollback()
        file_storage_service.delete_file(file_path)
        raise


def update_audit_report(
    db: Session, audit_report_id: int, changes: AuditReportChanges, editor: AppUser
) -> AuditReport:
    audit_report = get_audit_report(db, audit_report_id)
    if changes.fiscal_year is not None:
        ensure_fiscal_year_not_in_future(changes.fiscal_year)
        audit_report.fiscal_year = changes.fiscal_year
    if changes.auditor_name is not None:
        audit_report.auditor_name = changes.auditor_name.strip()
    if changes.file is None:
        return audit_report_repository.save(db, audit_report)
    return replace_audit_report_file(db, audit_report, changes.file, editor)


def replace_audit_report_file(db: Session, audit_report: AuditReport, file: BinaryIO, editor: AppUser) -> AuditReport:
    previous_file_path = audit_report.file_path
    new_file_path = file_storage_service.save_pdf(file, AUDIT_REPORTS_FOLDER)
    audit_report.file_path = new_file_path
    audit_report.uploaded_by = editor.id
    try:
        saved_audit_report = audit_report_repository.save(db, audit_report)
    except SQLAlchemyError:
        db.rollback()
        file_storage_service.delete_file(new_file_path)
        raise
    file_storage_service.delete_file(previous_file_path)
    return saved_audit_report


def delete_audit_report(db: Session, audit_report_id: int) -> None:
    audit_report = get_audit_report(db, audit_report_id)
    audit_report_repository.delete(db, audit_report)
    file_storage_service.delete_file(audit_report.file_path)


def get_audit_report_file(db: Session, audit_report_id: int) -> AuditReportFile:
    audit_report = get_audit_report(db, audit_report_id)
    file_path = file_storage_service.resolve_upload_path(audit_report.file_path)
    if not file_path.is_file():
        raise NotFoundError(FILE_NOT_FOUND_MESSAGE)
    return AuditReportFile(path=file_path, download_name=build_download_name(audit_report.fiscal_year))


def get_audit_report(db: Session, audit_report_id: int) -> AuditReport:
    audit_report = audit_report_repository.get_by_id(db, audit_report_id)
    if audit_report is None:
        raise NotFoundError(AUDIT_REPORT_NOT_FOUND_MESSAGE)
    return audit_report


def ensure_fiscal_year_not_in_future(fiscal_year: int) -> None:
    if fiscal_year > datetime.now(ZoneInfo(settings.APP_TIMEZONE)).year:
        raise InvalidDataError(FUTURE_FISCAL_YEAR_MESSAGE)


def build_download_name(fiscal_year: int) -> str:
    return f"{DOWNLOAD_NAME_PREFIX} {fiscal_year}{file_storage_service.PDF_EXTENSION}"
