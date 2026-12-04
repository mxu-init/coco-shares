from datetime import UTC, datetime, timedelta

from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, MeetingType, UserRole
from app.models import Meeting, MeetingCall

scenarios("meeting_update.feature")

MEETINGS_PATH = "/api/v1/meetings"
MISSING_MEETING_ID = 999
FUTURE_DAYS = 30
PAST_DAYS = -10
NEW_CALL_DAYS = 40
EARLIER_CALL_DAYS = 1
NEW_TITLE = "Junta General Extraordinaria"
NEW_ANNOUNCEMENT = "Nuevo anuncio"
NEW_LEGAL_TERMS = "Nuevo marco legal"
NEW_LOCATION = "Barcelona"
NEW_ONLINE_URL = "https://reunion.example.com/junta"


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
    meeting.calls = [
        MeetingCall(call_number=1, starts_at=now + timedelta(days=first_call_in_days), location="Madrid"),
        MeetingCall(call_number=2, starts_at=now + timedelta(days=first_call_in_days, hours=1), location="Madrid"),
    ]
    db_session.add(meeting)
    db_session.commit()
    return meeting


def build_call(days: int, hours: int = 0, **place: str) -> dict[str, str]:
    starts_at = datetime.now(UTC) + timedelta(days=days, hours=hours)
    return {"starts_at": starts_at.isoformat(), **place}


def update(client, auth_headers, meeting_id: int, role: str, payload: dict):
    return client.patch(f"{MEETINGS_PATH}/{meeting_id}", json=payload, headers=auth_headers(UserRole(role)))


@given("a draft meeting", target_fixture="meeting")
def draft_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=FUTURE_DAYS)


@given("a current published meeting", target_fixture="meeting")
def current_published_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=FUTURE_DAYS)


@given("a historic meeting", target_fixture="meeting")
def historic_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=PAST_DAYS)


@when(parsers.parse('a "{role}" updates the meeting with every field'), target_fixture="response")
def update_every_field(client, auth_headers, meeting: Meeting, role: str):
    payload = {
        "type": MeetingType.EXTRAORDINARY,
        "title": NEW_TITLE,
        "announcement": NEW_ANNOUNCEMENT,
        "legal_terms": NEW_LEGAL_TERMS,
        "first_call": build_call(NEW_CALL_DAYS, location=NEW_LOCATION),
        "second_call": build_call(NEW_CALL_DAYS, hours=1, online_url=NEW_ONLINE_URL),
    }
    return update(client, auth_headers, meeting.id, role, payload)


@when(parsers.parse('a "{role}" removes the second call of the meeting'), target_fixture="response")
def remove_second_call(client, auth_headers, meeting: Meeting, role: str):
    return update(client, auth_headers, meeting.id, role, {"second_call": None})


@when(parsers.parse('a "{role}" updates the texts and calls of the meeting'), target_fixture="response")
def update_texts_and_calls(client, auth_headers, meeting: Meeting, role: str):
    payload = {
        "title": NEW_TITLE,
        "announcement": NEW_ANNOUNCEMENT,
        "legal_terms": NEW_LEGAL_TERMS,
        "first_call": build_call(NEW_CALL_DAYS, location=NEW_LOCATION),
        "second_call": build_call(NEW_CALL_DAYS, hours=1, location=NEW_LOCATION),
    }
    return update(client, auth_headers, meeting.id, role, payload)


@when(parsers.parse('a "{role}" changes the meeting type to "{meeting_type}"'), target_fixture="response")
def change_type(client, auth_headers, meeting: Meeting, role: str, meeting_type: str):
    return update(client, auth_headers, meeting.id, role, {"type": meeting_type})


@when(parsers.parse('a "{role}" changes the meeting title to "{title}"'), target_fixture="response")
def change_title(client, auth_headers, meeting: Meeting, role: str, title: str):
    return update(client, auth_headers, meeting.id, role, {"title": title})


@when(parsers.parse('a "{role}" sends the meeting title as null'), target_fixture="response")
def send_null_title(client, auth_headers, meeting: Meeting, role: str):
    return update(client, auth_headers, meeting.id, role, {"title": None})


@when(parsers.parse('a "{role}" sends the meeting status in the update'), target_fixture="response")
def send_status(client, auth_headers, meeting: Meeting, role: str):
    return update(client, auth_headers, meeting.id, role, {"status": MeetingStatus.PUBLISHED})


@when(parsers.parse('a "{role}" moves the second call before the first one'), target_fixture="response")
def move_second_call_before_first(client, auth_headers, meeting: Meeting, role: str):
    payload = {"second_call": build_call(EARLIER_CALL_DAYS, location=NEW_LOCATION)}
    return update(client, auth_headers, meeting.id, role, payload)


@when(parsers.parse('a "{role}" updates a meeting that does not exist'), target_fixture="response")
def update_missing_meeting(client, auth_headers, role: str):
    return update(client, auth_headers, MISSING_MEETING_ID, role, {"title": NEW_TITLE})


@then("the meeting has the new data")
def check_new_data(response) -> None:
    body = response.json()
    assert body["type"] == MeetingType.EXTRAORDINARY
    assert body["title"] == NEW_TITLE
    assert body["announcement"] == NEW_ANNOUNCEMENT
    assert body["legal_terms"] == NEW_LEGAL_TERMS
    assert [call["location"] for call in body["calls"]] == [NEW_LOCATION, None]
    assert body["calls"][1]["online_url"] == NEW_ONLINE_URL


@then("the meeting only has the first call")
def check_only_first_call(response) -> None:
    assert [call["call_number"] for call in response.json()["calls"]] == [1]


@then("the meeting has the new texts and calls")
def check_new_texts_and_calls(response) -> None:
    body = response.json()
    assert body["type"] == MeetingType.ORDINARY
    assert body["title"] == NEW_TITLE
    assert body["announcement"] == NEW_ANNOUNCEMENT
    assert body["legal_terms"] == NEW_LEGAL_TERMS
    assert [call["location"] for call in body["calls"]] == [NEW_LOCATION, NEW_LOCATION]
