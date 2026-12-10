from datetime import UTC, datetime, timedelta
from decimal import Decimal
from pathlib import Path

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingStatus, MeetingType, RepresentationFormStatus, UserRole
from app.models import Document, Meeting, MeetingCall, RepresentationForm, Shareholder
from app.services import file_storage_service

scenarios("meeting_delete.feature")

MEETINGS_PATH = "/api/v1/meetings"
MISSING_MEETING_ID = 999
FUTURE_DAYS = 30
PAST_DAYS = -10
DOCUMENT_FILE_PATH = "meetings/test/documento.pdf"
PDF_CONTENT = b"%PDF-1.7\n%test document\n%%EOF\n"
FIRST_CALL_DAYS_BY_PHASE = {
    "current": FUTURE_DAYS,
    "historic": PAST_DAYS,
}


@pytest.fixture(autouse=True)
def upload_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    return tmp_path


def add_meeting(db_session: Session, *, status: MeetingStatus, first_call_in_days: int) -> Meeting:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title="Junta General Ordinaria",
        announcement="Anuncio de prueba",
        legal_terms="Marco legal de prueba",
        status=status,
        published_at=now if status == MeetingStatus.PUBLISHED else None,
    )
    meeting.calls = [MeetingCall(call_number=1, starts_at=now + timedelta(days=first_call_in_days), location="Madrid")]
    db_session.add(meeting)
    db_session.commit()
    return meeting


@given("a draft meeting with a document", target_fixture="meeting")
def draft_meeting_with_document(db_session: Session, upload_dir: Path) -> Meeting:
    meeting = add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=FUTURE_DAYS)
    stored_file = upload_dir / DOCUMENT_FILE_PATH
    stored_file.parent.mkdir(parents=True)
    stored_file.write_bytes(PDF_CONTENT)
    meeting.documents.append(Document(title="Orden del día", file_path=DOCUMENT_FILE_PATH))
    db_session.commit()
    return meeting


@given("a draft meeting with a representation form", target_fixture="meeting")
def draft_meeting_with_form(db_session: Session, create_user) -> Meeting:
    meeting = add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=FUTURE_DAYS)
    user = create_user(UserRole.USER)
    user.shareholder = Shareholder(shares_count=100, shares_percentage=Decimal("1.5"), share_capital=Decimal("100"))
    db_session.add(
        RepresentationForm(
            meeting=meeting,
            shareholder=user.shareholder,
            sent_to=user.email,
            status=RepresentationFormStatus.SENT,
        )
    )
    db_session.commit()
    return meeting


@given("the document file cannot be removed")
def document_file_cannot_be_removed(monkeypatch: pytest.MonkeyPatch) -> None:
    def fail_to_delete(relative_path: str) -> None:
        raise PermissionError(relative_path)

    monkeypatch.setattr(file_storage_service, "delete_file", fail_to_delete)


@given(parsers.parse("a {phase} meeting"), target_fixture="meeting")
def published_meeting(db_session: Session, phase: str) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=FIRST_CALL_DAYS_BY_PHASE[phase])


@when(parsers.parse('a "{role}" deletes the meeting'), target_fixture="response")
def delete_meeting(client, auth_headers, meeting: Meeting, role: str):
    return client.delete(f"{MEETINGS_PATH}/{meeting.id}", headers=auth_headers(UserRole(role)))


@when(parsers.parse('a "{role}" deletes a meeting that does not exist'), target_fixture="response")
def delete_missing_meeting(client, auth_headers, role: str):
    return client.delete(f"{MEETINGS_PATH}/{MISSING_MEETING_ID}", headers=auth_headers(UserRole(role)))


@then("the meeting, its calls and its documents no longer exist")
def check_meeting_deleted(db_session: Session, meeting: Meeting) -> None:
    db_session.expire_all()
    assert db_session.get(Meeting, meeting.id) is None
    assert db_session.scalar(select(MeetingCall).where(MeetingCall.meeting_id == meeting.id)) is None
    assert db_session.scalar(select(Document).where(Document.meeting_id == meeting.id)) is None


@then("the meeting and its representation forms no longer exist")
def check_meeting_and_forms_deleted(db_session: Session, meeting: Meeting) -> None:
    db_session.expire_all()
    assert db_session.get(Meeting, meeting.id) is None
    assert db_session.scalar(select(RepresentationForm).where(RepresentationForm.meeting_id == meeting.id)) is None


@then("the document file is removed from the upload folder")
def check_file_removed(upload_dir: Path) -> None:
    assert not (upload_dir / DOCUMENT_FILE_PATH).exists()


@then("the empty folder of the meeting is removed")
def check_folder_removed(upload_dir: Path) -> None:
    assert not (upload_dir / DOCUMENT_FILE_PATH).parent.exists()


@then("the meeting still exists")
def check_meeting_exists(db_session: Session, meeting: Meeting) -> None:
    db_session.expire_all()
    assert db_session.get(Meeting, meeting.id) is not None
