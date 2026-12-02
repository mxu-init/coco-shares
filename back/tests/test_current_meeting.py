from datetime import UTC, datetime, timedelta

from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, MeetingType, PageKey, UserRole
from app.models import Document, Meeting, MeetingCall, PageContent
from app.services.meeting_service import start_of_madrid_day

scenarios("current_meeting.feature")

CURRENT_MEETING_PATH = "/api/v1/meetings/current"
MEETING_TITLE = "Junta General Ordinaria"
DOCUMENT_TITLE = "Orden del día"
ONLINE_URL = "https://meet.example.com"
NO_ACTIVE_MEETING_TITLE = "No hay ninguna junta convocada"
NO_ACTIVE_MEETING_BODY = "Hoy no hay ninguna junta convocada"
PUBLIC_MEETING_FIELDS = {
    "id",
    "type",
    "title",
    "announcement",
    "legal_terms",
    "published_at",
    "calls",
    "documents",
}


def add_meeting(db_session: Session, *, status: MeetingStatus, first_call_in_days: int) -> None:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title=MEETING_TITLE,
        announcement="Anuncio de prueba",
        legal_terms="Marco legal de prueba",
        status=status,
        published_at=now,
    )
    meeting.calls = [
        MeetingCall(call_number=1, starts_at=now + timedelta(days=first_call_in_days), location="Madrid"),
        MeetingCall(call_number=2, starts_at=now + timedelta(days=first_call_in_days + 1), online_url=ONLINE_URL),
    ]
    meeting.documents = [Document(title=DOCUMENT_TITLE, file_path="uploads/order-of-the-day.pdf")]
    db_session.add(meeting)
    db_session.commit()


@given("a published meeting whose calls are still to come")
def published_meeting_to_come(db_session: Session) -> None:
    add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=30)


@given("a draft meeting whose calls are still to come")
def draft_meeting_to_come(db_session: Session) -> None:
    add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=30)


@given("a published meeting whose calls have already passed")
def published_meeting_passed(db_session: Session) -> None:
    add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=-10)


@given("a published meeting whose only call was at the start of today in Madrid")
def published_meeting_earlier_today(db_session: Session) -> None:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title=MEETING_TITLE,
        announcement="Anuncio de prueba",
        legal_terms="Marco legal de prueba",
        status=MeetingStatus.PUBLISHED,
        published_at=now,
    )
    meeting.calls = [MeetingCall(call_number=1, starts_at=start_of_madrid_day(now), location="Madrid")]
    db_session.add(meeting)
    db_session.commit()


@given("the informative text for when there is no meeting")
def no_active_meeting_text(db_session: Session) -> None:
    db_session.add(
        PageContent(page_key=PageKey.NO_ACTIVE_MEETING, title=NO_ACTIVE_MEETING_TITLE, body=NO_ACTIVE_MEETING_BODY)
    )
    db_session.commit()


@when(parsers.parse('a "{role}" requests the current meeting'), target_fixture="response")
def request_current_meeting(client, auth_headers, role: str):
    return client.get(CURRENT_MEETING_PATH, headers=auth_headers(UserRole(role)))


@when("the current meeting is requested without a token", target_fixture="response")
def request_without_token(client):
    return client.get(CURRENT_MEETING_PATH)


@then("the response includes the meeting with its calls and documents")
def check_meeting(response) -> None:
    body = response.json()
    assert set(body) == PUBLIC_MEETING_FIELDS
    assert body["title"] == MEETING_TITLE
    assert [call["call_number"] for call in body["calls"]] == [1, 2]
    assert body["calls"][1]["online_url"] == ONLINE_URL
    assert [document["title"] for document in body["documents"]] == [DOCUMENT_TITLE]
    assert "file_path" not in body["documents"][0]