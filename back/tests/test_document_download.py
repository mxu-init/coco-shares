from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingStatus, MeetingType, UserRole
from app.models import Document, Meeting, MeetingCall
from app.models.meeting_call_model import FIRST_CALL_NUMBER

scenarios("document_download.feature")

UNKNOWN_ID = 999999
PDF_CONTENT = b"%PDF-1.7\n%test document\n%%EOF\n"
PDF_MIME_TYPE = "application/pdf"
STORED_FILE_PATH = "meetings/1/stored-document.pdf"
MISSING_FILE_PATH = "meetings/1/missing-document.pdf"
LIST_FIELDS = {"id", "title", "uploaded_at"}
CURRENT_CALL_OFFSET = timedelta(days=30)
HISTORIC_CALL_OFFSET = -timedelta(days=30)


@pytest.fixture(autouse=True)
def upload_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    return tmp_path


def documents_path(meeting_id: int) -> str:
    return f"/api/v1/meetings/{meeting_id}/documents"


def file_path(document_id: int) -> str:
    return f"/api/v1/documents/{document_id}/file"


def add_document(
    db_session: Session,
    upload_dir: Path,
    *,
    status: MeetingStatus,
    title: str,
    call_offset: timedelta = CURRENT_CALL_OFFSET,
    store_file: bool = True,
) -> Document:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title="Junta 2026",
        announcement="Anuncio",
        legal_terms="Bases",
        status=status,
        published_at=now if status == MeetingStatus.PUBLISHED else None,
        calls=[MeetingCall(call_number=FIRST_CALL_NUMBER, starts_at=now + call_offset, location="Madrid")],
    )
    relative_path = STORED_FILE_PATH if store_file else MISSING_FILE_PATH
    meeting.documents = [Document(title=title, file_path=relative_path)]
    db_session.add(meeting)
    db_session.commit()
    if store_file:
        stored_file = upload_dir / relative_path
        stored_file.parent.mkdir(parents=True, exist_ok=True)
        stored_file.write_bytes(PDF_CONTENT)
    return meeting.documents[0]


@given(parsers.parse('a published meeting with the document "{title}"'), target_fixture="document")
def published_meeting_with_document(db_session: Session, upload_dir: Path, title: str) -> Document:
    return add_document(db_session, upload_dir, status=MeetingStatus.PUBLISHED, title=title)


@given(parsers.parse('a historic meeting with the document "{title}"'), target_fixture="document")
def historic_meeting_with_document(db_session: Session, upload_dir: Path, title: str) -> Document:
    return add_document(
        db_session, upload_dir, status=MeetingStatus.PUBLISHED, title=title, call_offset=HISTORIC_CALL_OFFSET
    )


@given(parsers.parse('a draft meeting with the document "{title}"'), target_fixture="document")
def draft_meeting_with_document(db_session: Session, upload_dir: Path, title: str) -> Document:
    return add_document(db_session, upload_dir, status=MeetingStatus.DRAFT, title=title)


@given("a published meeting with a document whose file is missing from the storage", target_fixture="document")
def published_meeting_with_missing_file(db_session: Session, upload_dir: Path) -> Document:
    return add_document(db_session, upload_dir, status=MeetingStatus.PUBLISHED, title="Acta", store_file=False)


@when(parsers.parse('a "{role}" lists the documents of the meeting'), target_fixture="response")
def list_documents(client, auth_headers, document: Document, role: str):
    return client.get(documents_path(document.meeting_id), headers=auth_headers(UserRole(role)))


@when(parsers.parse('a "{role}" lists the documents of a meeting that does not exist'), target_fixture="response")
def list_documents_of_unknown_meeting(client, auth_headers, role: str):
    return client.get(documents_path(UNKNOWN_ID), headers=auth_headers(UserRole(role)))


@when("an anonymous visitor lists the documents of the meeting", target_fixture="response")
def list_documents_anonymously(client, document: Document):
    return client.get(documents_path(document.meeting_id))


@when(parsers.parse('a "{role}" downloads the document'), target_fixture="response")
def download_document(client, auth_headers, document: Document, role: str):
    return client.get(file_path(document.id), headers=auth_headers(UserRole(role)))


@when(parsers.parse('a "{role}" downloads a document that does not exist'), target_fixture="response")
def download_unknown_document(client, auth_headers, role: str):
    return client.get(file_path(UNKNOWN_ID), headers=auth_headers(UserRole(role)))


@when("an anonymous visitor downloads the document", target_fixture="response")
def download_document_anonymously(client, document: Document):
    return client.get(file_path(document.id))


@then(parsers.parse('the list only shows the document "{title}" with its upload date'))
def check_document_list(response, title: str) -> None:
    documents = response.json()
    assert [item["title"] for item in documents] == [title]
    assert set(documents[0]) == LIST_FIELDS


@then("the response is the stored PDF as a private attachment")
def check_downloaded_file(response) -> None:
    assert response.content == PDF_CONTENT
    assert response.headers["content-type"] == PDF_MIME_TYPE
    assert response.headers["content-disposition"].startswith("attachment")
    assert ".pdf" in response.headers["content-disposition"]
    assert "no-store" in response.headers["cache-control"]