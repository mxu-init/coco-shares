from collections.abc import Callable
from pathlib import Path

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingType, UserRole
from app.models import Document, Meeting

scenarios("document_delete.feature")

UNKNOWN_DOCUMENT_ID = 999999
STORED_FILE_PATH = "meetings/1/document.pdf"
STORED_FILE_CONTENT = b"%PDF-1.7\n%test document\n%%EOF\n"


@pytest.fixture(autouse=True)
def upload_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    return tmp_path


def document_path(document_id: int) -> str:
    return f"/api/v1/documents/{document_id}"


@given("a meeting with a stored document exists", target_fixture="document")
def create_document(db_session: Session, upload_dir: Path) -> Document:
    meeting = Meeting(type=MeetingType.ORDINARY, title="Junta 2026", announcement="Anuncio", legal_terms="Bases")
    document = Document(title="Orden del día", file_path=STORED_FILE_PATH)
    meeting.documents.append(document)
    db_session.add(meeting)
    db_session.commit()
    stored_file = upload_dir / STORED_FILE_PATH
    stored_file.parent.mkdir(parents=True)
    stored_file.write_bytes(STORED_FILE_CONTENT)
    return document


@given("the document file is missing")
def remove_document_file(upload_dir: Path) -> None:
    (upload_dir / STORED_FILE_PATH).unlink()


@given(parsers.parse('a "{role}" is logged in'), target_fixture="headers")
def logged_user_headers(auth_headers: Callable[[UserRole], dict[str, str]], role: str) -> dict[str, str]:
    return auth_headers(UserRole(role))


@when("they delete the document", target_fixture="response")
def delete_document(client, headers, document: Document):
    return client.delete(document_path(document.id), headers=headers)


@when("they delete a document that does not exist", target_fixture="response")
def delete_unknown_document(client, headers):
    return client.delete(document_path(UNKNOWN_DOCUMENT_ID), headers=headers)


@when("an anonymous visitor deletes the document", target_fixture="response")
def delete_document_anonymously(client, document: Document):
    return client.delete(document_path(document.id))


@then("the document no longer exists")
def check_document_deleted(db_session: Session, document: Document) -> None:
    db_session.expire_all()
    assert db_session.get(Document, document.id) is None


@then("the document still exists")
def check_document_kept(db_session: Session, document: Document) -> None:
    db_session.expire_all()
    assert db_session.get(Document, document.id) is not None


@then("the document file is removed from the upload folder")
def check_file_removed(upload_dir: Path) -> None:
    assert not (upload_dir / STORED_FILE_PATH).exists()


@then("the document file is kept in the upload folder")
def check_file_kept(upload_dir: Path) -> None:
    assert (upload_dir / STORED_FILE_PATH).read_bytes() == STORED_FILE_CONTENT
