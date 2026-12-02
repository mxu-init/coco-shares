from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingStatus, MeetingType, UserRole
from app.core.security import create_access_token
from app.main import app
from app.models import AppUser, Document, Meeting, MeetingCall
from app.repositories import document_repository
from app.services import file_storage_service

scenarios("document_upload.feature")

UNKNOWN_MEETING_ID = 999999
VALID_PDF_CONTENT = b"%PDF-1.7\n%test document\n%%EOF\n"
NOT_PDF_CONTENT = b"PK\x03\x04 this is a zip file"
PDF_MIME_TYPE = "application/pdf"
CALL_OFFSET = timedelta(days=30)
MEETING_CALL_STARTS_AT = {
    "current": datetime.now(UTC) + CALL_OFFSET,
    "historic": datetime.now(UTC) - CALL_OFFSET,
}


@pytest.fixture(autouse=True)
def upload_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    return tmp_path


def documents_path(meeting_id: int) -> str:
    return f"/api/v1/meetings/{meeting_id}/documents"


def upload(client, meeting_id: int, title: str, content: bytes, headers: dict[str, str] | None = None):
    return client.post(
        documents_path(meeting_id),
        data={"title": title},
        files={"file": ("documento.pdf", content, PDF_MIME_TYPE)},
        headers=headers or {},
    )


def stored_files(upload_dir: Path) -> list[Path]:
    return [path for path in upload_dir.rglob("*") if path.is_file()]


@given("a meeting exists", target_fixture="meeting")
def create_meeting(db_session: Session) -> Meeting:
    meeting = Meeting(type=MeetingType.ORDINARY, title="Junta 2026", announcement="Anuncio", legal_terms="Bases")
    db_session.add(meeting)
    db_session.commit()
    return meeting


@given(parsers.parse("the meeting is {phase}"))
def set_meeting_phase(db_session: Session, meeting: Meeting, phase: str) -> None:
    if phase not in MEETING_CALL_STARTS_AT:
        return
    meeting.status = MeetingStatus.PUBLISHED
    meeting.published_at = datetime.now(UTC)
    meeting.calls.append(MeetingCall(call_number=1, starts_at=MEETING_CALL_STARTS_AT[phase], location="Madrid"))
    db_session.commit()


@given("the database fails when saving the document")
def fail_document_save(monkeypatch: pytest.MonkeyPatch) -> None:
    def raise_database_error(*_) -> Document:
        raise SQLAlchemyError()

    monkeypatch.setattr(document_repository, "add", raise_database_error)


@given("the disk fails while writing the file")
def fail_file_write(monkeypatch: pytest.MonkeyPatch) -> None:
    def write_partially_and_fail(_, destination: Path) -> None:
        destination.write_bytes(VALID_PDF_CONTENT)
        raise OSError()

    monkeypatch.setattr(file_storage_service, "write_within_size_limit", write_partially_and_fail)


@given(parsers.parse('a "{role}" is logged in'), target_fixture="logged_user")
def logged_user(create_user, role: str) -> AppUser:
    return create_user(UserRole(role))


@pytest.fixture
def headers(logged_user: AppUser) -> dict[str, str]:
    token = create_access_token(subject=str(logged_user.id), role=logged_user.role)
    return {"Authorization": f"Bearer {token}"}


@when(parsers.parse('they upload a valid PDF titled "{title}"'), target_fixture="response")
def upload_valid_pdf(client, headers, meeting: Meeting, title: str):
    return upload(client, meeting.id, title, VALID_PDF_CONTENT, headers)


@when(parsers.parse('they upload a valid PDF titled "{title}" while the server fails'), target_fixture="response")
def upload_while_server_fails(client, headers, meeting: Meeting, title: str):
    client_without_raising = TestClient(app, raise_server_exceptions=False)
    return upload(client_without_raising, meeting.id, title, VALID_PDF_CONTENT, headers)


@when(parsers.parse('they upload a file that is not a PDF titled "{title}"'), target_fixture="response")
def upload_not_pdf(client, headers, meeting: Meeting, title: str):
    return upload(client, meeting.id, title, NOT_PDF_CONTENT, headers)


@when(parsers.parse('they upload a PDF of exactly 25 MB titled "{title}"'), target_fixture="response")
def upload_pdf_at_size_limit(client, headers, meeting: Meeting, title: str):
    content_at_limit = VALID_PDF_CONTENT.ljust(settings.MAX_FILE_SIZE_BYTES, b"0")
    return upload(client, meeting.id, title, content_at_limit, headers)


@when(parsers.parse('they upload a PDF larger than 25 MB titled "{title}"'), target_fixture="response")
def upload_oversized_pdf(client, headers, meeting: Meeting, title: str):
    oversized_content = VALID_PDF_CONTENT.ljust(settings.MAX_FILE_SIZE_BYTES + 1, b"0")
    return upload(client, meeting.id, title, oversized_content, headers)


@when(
    parsers.parse('they upload a valid PDF titled "{title}" to a meeting that does not exist'),
    target_fixture="response",
)
def upload_to_unknown_meeting(client, headers, title: str):
    return upload(client, UNKNOWN_MEETING_ID, title, VALID_PDF_CONTENT, headers)


@when(parsers.parse('an anonymous visitor uploads a valid PDF titled "{title}"'), target_fixture="response")
def upload_anonymously(client, meeting: Meeting, title: str):
    return upload(client, meeting.id, title, VALID_PDF_CONTENT)


@then(parsers.parse('the meeting has a document titled "{title}" uploaded by them'))
def check_document_saved(db_session: Session, meeting: Meeting, logged_user: AppUser, response, title: str) -> None:
    document = db_session.scalar(select(Document).where(Document.meeting_id == meeting.id))
    assert document is not None
    assert document.title == title
    assert document.uploaded_by == logged_user.id
    assert response.json()["id"] == document.id
    assert "file_path" not in response.json()


@then("the uploaded file is stored in the upload folder")
def check_file_stored(db_session: Session, meeting: Meeting, upload_dir: Path) -> None:
    document = db_session.scalar(select(Document).where(Document.meeting_id == meeting.id))
    stored_file = upload_dir / document.file_path
    assert stored_file.read_bytes() == VALID_PDF_CONTENT


@then("the meeting has no documents")
def check_no_documents(db_session: Session, meeting: Meeting) -> None:
    assert db_session.scalar(select(Document).where(Document.meeting_id == meeting.id)) is None


@then("the upload folder is empty")
def check_upload_folder_empty(upload_dir: Path) -> None:
    assert stored_files(upload_dir) == []
