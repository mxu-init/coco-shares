from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import quote

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import UserRole
from app.models import AuditReport

scenarios("audit_report.feature")

AUDIT_REPORTS_PATH = "/api/v1/audit-reports"
UNKNOWN_AUDIT_REPORT_ID = 999999
STORED_PDF_CONTENT = b"%PDF-1.7\n%stored audit report\n%%EOF\n"
NEW_PDF_CONTENT = b"%PDF-1.7\n%new audit report\n%%EOF\n"
NOT_PDF_CONTENT = b"PK\x03\x04 this is a zip file"
PDF_MIME_TYPE = "application/pdf"
AUDIT_REPORTS_FOLDER = "audit_reports"


@pytest.fixture
def upload_dir() -> Path:
    return Path(settings.UPLOAD_DIR)


def audit_report_path(audit_report_id: int) -> str:
    return f"{AUDIT_REPORTS_PATH}/{audit_report_id}"


def pdf_file(content: bytes) -> dict[str, tuple[str, bytes, str]]:
    return {"file": ("informe.pdf", content, PDF_MIME_TYPE)}


def stored_files(upload_dir: Path) -> list[Path]:
    return [path for path in upload_dir.rglob("*") if path.is_file()]


def upload(client, headers, fiscal_year: str, auditor_name: str, content: bytes | None = STORED_PDF_CONTENT):
    files = pdf_file(content) if content is not None else None
    data = {"fiscal_year": fiscal_year, "auditor_name": auditor_name}
    return client.post(AUDIT_REPORTS_PATH, data=data, files=files, headers=headers)


@given(
    parsers.parse('an audit report of {fiscal_year:d} signed by "{auditor_name}" is stored'),
    target_fixture="audit_report",
)
def store_audit_report(db_session: Session, upload_dir: Path, fiscal_year: int, auditor_name: str) -> AuditReport:
    file_path = f"{AUDIT_REPORTS_FOLDER}/{fiscal_year}.pdf"
    stored_file = upload_dir / file_path
    stored_file.parent.mkdir(parents=True, exist_ok=True)
    stored_file.write_bytes(STORED_PDF_CONTENT)
    audit_report = AuditReport(fiscal_year=fiscal_year, auditor_name=auditor_name, file_path=file_path)
    db_session.add(audit_report)
    db_session.commit()
    return audit_report


@given(parsers.parse('a "{role}" is logged in'), target_fixture="headers")
def role_headers(auth_headers, role: str) -> dict[str, str]:
    return auth_headers(UserRole(role))


@given("nobody is logged in", target_fixture="headers")
def no_headers() -> dict[str, str]:
    return {}


@when("the audit reports are listed", target_fixture="response")
def list_audit_reports(client, headers):
    return client.get(AUDIT_REPORTS_PATH, headers=headers)


@when(
    parsers.parse('an audit report of {fiscal_year:d} signed by "{auditor_name}" is uploaded'),
    target_fixture="response",
)
def upload_audit_report(client, headers, fiscal_year: int, auditor_name: str):
    return upload(client, headers, str(fiscal_year), auditor_name)


@when(
    parsers.parse('an audit report of {fiscal_year:d} signed by "{auditor_name}" is uploaded without a file'),
    target_fixture="response",
)
def upload_without_file(client, headers, fiscal_year: int, auditor_name: str):
    return upload(client, headers, str(fiscal_year), auditor_name, content=None)


@when(
    parsers.parse('an audit report of next year signed by "{auditor_name}" is uploaded'),
    target_fixture="response",
)
def upload_next_year(client, headers, auditor_name: str):
    return upload(client, headers, str(datetime.now(UTC).year + 1), auditor_name)


@when(
    parsers.parse("an audit report of {fiscal_year:d} is uploaded with a file that is not a PDF"),
    target_fixture="response",
)
def upload_not_pdf(client, headers, fiscal_year: int):
    return upload(client, headers, str(fiscal_year), "Ana Ruiz Vega", NOT_PDF_CONTENT)


@when(
    parsers.parse("an audit report of {fiscal_year:d} is uploaded with a PDF of exactly 25 MB"),
    target_fixture="response",
)
def upload_pdf_at_size_limit(client, headers, fiscal_year: int):
    content = STORED_PDF_CONTENT.ljust(settings.MAX_FILE_SIZE_BYTES, b"0")
    return upload(client, headers, str(fiscal_year), "Ana Ruiz Vega", content)


@when(
    parsers.parse("an audit report of {fiscal_year:d} is uploaded with a PDF larger than 25 MB"),
    target_fixture="response",
)
def upload_oversized_pdf(client, headers, fiscal_year: int):
    content = STORED_PDF_CONTENT.ljust(settings.MAX_FILE_SIZE_BYTES + 1, b"0")
    return upload(client, headers, str(fiscal_year), "Ana Ruiz Vega", content)


@when(
    parsers.parse('an audit report is uploaded with the fiscal year "{fiscal_year}" and the auditor "{auditor_name}"'),
    target_fixture="response",
)
def upload_with_fields(client, headers, fiscal_year: str, auditor_name: str):
    return upload(client, headers, fiscal_year, auditor_name)


@when(
    parsers.parse('an audit report is uploaded with the fiscal year "{fiscal_year}" and the auditor ""'),
    target_fixture="response",
)
def upload_with_blank_auditor(client, headers, fiscal_year: str):
    return upload(client, headers, fiscal_year, " ")


@when(
    parsers.parse('the audit report is edited to {fiscal_year:d} signed by "{auditor_name}"'),
    target_fixture="response",
)
def edit_audit_report(client, headers, audit_report: AuditReport, fiscal_year: int, auditor_name: str):
    data = {"fiscal_year": str(fiscal_year), "auditor_name": auditor_name}
    return client.patch(audit_report_path(audit_report.id), data=data, headers=headers)


@when("the PDF of the audit report is replaced", target_fixture="response")
def replace_pdf(client, headers, audit_report: AuditReport):
    return client.patch(audit_report_path(audit_report.id), files=pdf_file(NEW_PDF_CONTENT), headers=headers)


@when("the PDF of the audit report is replaced with a file that is not a PDF", target_fixture="response")
def replace_with_not_pdf(client, headers, audit_report: AuditReport):
    return client.patch(audit_report_path(audit_report.id), files=pdf_file(NOT_PDF_CONTENT), headers=headers)


@when("the audit report with id 999999 is edited", target_fixture="response")
def edit_unknown_audit_report(client, headers):
    return client.patch(
        audit_report_path(UNKNOWN_AUDIT_REPORT_ID), data={"auditor_name": "Marta León Gil"}, headers=headers
    )


@when("the audit report is deleted", target_fixture="response")
def delete_audit_report(client, headers, audit_report: AuditReport):
    return client.delete(audit_report_path(audit_report.id), headers=headers)


@when("the audit report with id 999999 is deleted", target_fixture="response")
def delete_unknown_audit_report(client, headers):
    return client.delete(audit_report_path(UNKNOWN_AUDIT_REPORT_ID), headers=headers)


@when("the PDF of the audit report is downloaded", target_fixture="response")
def download_pdf(client, headers, audit_report: AuditReport):
    return client.get(f"{audit_report_path(audit_report.id)}/file", headers=headers)


@when("the PDF of the audit report with id 999999 is downloaded", target_fixture="response")
def download_unknown_pdf(client, headers):
    return client.get(f"{audit_report_path(UNKNOWN_AUDIT_REPORT_ID)}/file", headers=headers)


@then(parsers.parse('the listed fiscal years are "{fiscal_years}"'))
def check_listed_years(response, fiscal_years: str) -> None:
    assert [str(report["fiscal_year"]) for report in response.json()] == fiscal_years.split(", ")
    assert all("file_path" not in report for report in response.json())


@then(parsers.parse("there are {total:d} audit reports"))
def check_total(db_session: Session, total: int) -> None:
    assert db_session.scalar(select(func.count()).select_from(AuditReport)) == total


@then(
    parsers.parse(
        'the audit report of {fiscal_year:d} is signed by "{auditor_name}" and stored in the upload folder'
    )
)
def check_saved_report(db_session: Session, upload_dir: Path, fiscal_year: int, auditor_name: str) -> None:
    db_session.expire_all()
    audit_report = db_session.scalar(select(AuditReport).where(AuditReport.fiscal_year == fiscal_year))
    assert audit_report.auditor_name == auditor_name
    assert (upload_dir / audit_report.file_path).read_bytes() == STORED_PDF_CONTENT


@then("the audit report keeps its fiscal year and auditor")
def check_unchanged(db_session: Session, audit_report: AuditReport) -> None:
    db_session.refresh(audit_report)
    assert (audit_report.fiscal_year, audit_report.auditor_name) == (2023, "Laura Méndez Ruiz")


@then("only the stored audit report file is in the upload folder")
def check_only_stored_file(upload_dir: Path, audit_report: AuditReport) -> None:
    assert stored_files(upload_dir) == [upload_dir / audit_report.file_path]


@then("only the new PDF is in the upload folder")
def check_only_new_file(upload_dir: Path) -> None:
    assert [path.read_bytes() for path in stored_files(upload_dir)] == [NEW_PDF_CONTENT]


@then("the upload folder is empty")
def check_upload_folder_empty(upload_dir: Path) -> None:
    assert stored_files(upload_dir) == []


@then(parsers.parse('the invalid field is "{field}"'))
def check_invalid_field(response, field: str) -> None:
    assert [error["loc"][-1] for error in response.json()["errors"]] == [field]


@then(parsers.parse('the downloaded file is the stored PDF named "{file_name}"'))
def check_download(response, file_name: str) -> None:
    assert response.content == STORED_PDF_CONTENT
    assert response.headers["content-type"] == PDF_MIME_TYPE
    assert quote(file_name) in response.headers["content-disposition"]
