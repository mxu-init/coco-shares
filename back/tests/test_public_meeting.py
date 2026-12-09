from datetime import UTC, datetime, timedelta

from pytest_bdd import given, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, MeetingType, PageKey
from app.models import Document, Meeting, MeetingCall, PageContent

scenarios("public_meeting.feature")

PUBLIC_MEETING_PATH = "/api/v1/public/meeting"
NO_ACTIVE_MEETING_TEXT_PATH = "/api/v1/public/no-active-meeting"
MEETING_TITLE = "Junta General Ordinaria"
ANNOUNCEMENT = "Anuncio de prueba"
LOCATION = "Madrid"
ONLINE_URL = "https://meet.example.com"
NO_ACTIVE_MEETING_TITLE = "Sin juntas convocadas"
DEFAULT_NO_ACTIVE_MEETING_TITLE = "No hay ninguna junta convocada"
NO_ACTIVE_MEETING_BODY = "A la fecha de hoy no hay ninguna junta convocada"
PUBLIC_MEETING_FIELDS = {"type", "title", "published_at", "announcement", "calls"}
PUBLIC_CALL_FIELDS = {"call_number", "starts_at", "location"}


def add_meeting(db_session: Session, *, status: MeetingStatus, first_call_in_days: int) -> None:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title=MEETING_TITLE,
        announcement=ANNOUNCEMENT,
        legal_terms="Marco legal de prueba",
        status=status,
        published_at=now,
    )
    meeting.calls = [
        MeetingCall(call_number=1, starts_at=now + timedelta(days=first_call_in_days), location=LOCATION),
        MeetingCall(call_number=2, starts_at=now + timedelta(days=first_call_in_days + 1), online_url=ONLINE_URL),
    ]
    meeting.documents = [Document(title="Orden del día", file_path="uploads/order-of-the-day.pdf")]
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


@given("the informative text for when there is no meeting")
def no_active_meeting_text(db_session: Session) -> None:
    db_session.add(
        PageContent(page_key=PageKey.NO_ACTIVE_MEETING, title=NO_ACTIVE_MEETING_TITLE, body=NO_ACTIVE_MEETING_BODY)
    )
    db_session.commit()


@when("the public meeting is requested", target_fixture="response")
def request_public_meeting(client):
    return client.get(PUBLIC_MEETING_PATH)


@when("the informative text is requested", target_fixture="response")
def request_no_active_meeting_text(client):
    return client.get(NO_ACTIVE_MEETING_TEXT_PATH)


@then("the response includes the announcement with its calls")
def check_announcement(response) -> None:
    body = response.json()
    assert body["type"] == MeetingType.ORDINARY
    assert body["title"] == MEETING_TITLE
    assert body["announcement"] == ANNOUNCEMENT
    assert body["published_at"] is not None
    assert [call["call_number"] for call in body["calls"]] == [1, 2]
    assert [call["location"] for call in body["calls"]] == [LOCATION, None]


@then("the response does not include documents, legal terms or online links")
def check_private_data_hidden(response) -> None:
    body = response.json()
    assert set(body) == PUBLIC_MEETING_FIELDS
    assert all(set(call) == PUBLIC_CALL_FIELDS for call in body["calls"])
    assert ONLINE_URL not in response.text


@then("the response includes the title and the body of the informative text")
def check_informative_text(response) -> None:
    assert response.json() == {"title": NO_ACTIVE_MEETING_TITLE, "body": NO_ACTIVE_MEETING_BODY}


@then("the response includes the default title without body")
def check_default_informative_text(response) -> None:
    assert response.json() == {"title": DEFAULT_NO_ACTIVE_MEETING_TITLE, "body": ""}
