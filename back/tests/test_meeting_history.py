from datetime import UTC, datetime, timedelta

from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.enums import MeetingPhase, MeetingStatus, MeetingType, UserRole
from app.models import Document, Meeting, MeetingCall
from app.services import meeting_service

scenarios("meeting_history.feature")

MEETINGS_PATH = "/api/v1/meetings"
MEETING_TITLE = "Junta General Ordinaria"
MADRID = meeting_service.MADRID_TIME_ZONE
DAYS_TO_THE_LAST_CALL = 30


def madrid_moment(text: str) -> datetime:
    return datetime.fromisoformat(text).replace(tzinfo=MADRID)


def build_meeting(status: MeetingStatus, call_moments: list[datetime], title: str = MEETING_TITLE) -> Meeting:
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title=title,
        announcement="Anuncio de prueba",
        legal_terms="Marco legal de prueba",
        status=status,
        published_at=min(call_moments) - timedelta(days=DAYS_TO_THE_LAST_CALL),
    )
    meeting.calls = [
        MeetingCall(call_number=number, starts_at=moment)
        for number, moment in enumerate(sorted(call_moments), start=1)
    ]
    return meeting


def save_meeting(db_session: Session, meeting: Meeting) -> Meeting:
    meeting.documents = [Document(title="Orden del día", file_path="uploads/order-of-the-day.pdf")]
    db_session.add(meeting)
    db_session.commit()
    return meeting


def save_relative_meeting(db_session: Session, status: MeetingStatus, last_call_in_days: int, title: str = MEETING_TITLE):
    last_call = datetime.now(UTC) + timedelta(days=last_call_in_days)
    meeting = build_meeting(status, [last_call - timedelta(days=1), last_call], title)
    return save_meeting(db_session, meeting)


@given(parsers.parse('a draft meeting whose last call is on "{call}" Madrid time'), target_fixture="meeting")
def draft_meeting_with_call(call: str) -> Meeting:
    return build_meeting(MeetingStatus.DRAFT, [madrid_moment(call)])


@given(parsers.parse('a published meeting whose last call is on "{call}" Madrid time'), target_fixture="meeting")
def published_meeting_with_call(call: str) -> Meeting:
    return build_meeting(MeetingStatus.PUBLISHED, [madrid_moment(call)])


@given(
    parsers.parse('a published meeting with calls on "{first_call}" and "{second_call}" Madrid time'),
    target_fixture="meeting",
)
def published_meeting_with_two_calls(first_call: str, second_call: str) -> Meeting:
    return build_meeting(MeetingStatus.PUBLISHED, [madrid_moment(first_call), madrid_moment(second_call)])


@given("a published meeting whose calls are still to come", target_fixture="meeting")
def published_meeting_to_come(db_session: Session) -> Meeting:
    return save_relative_meeting(db_session, MeetingStatus.PUBLISHED, last_call_in_days=30)


@given("a draft meeting whose calls are still to come", target_fixture="meeting")
def draft_meeting_to_come(db_session: Session) -> Meeting:
    return save_relative_meeting(db_session, MeetingStatus.DRAFT, last_call_in_days=30)


@given("a published meeting whose calls have already passed", target_fixture="meeting")
def published_meeting_passed(db_session: Session) -> Meeting:
    return save_relative_meeting(db_session, MeetingStatus.PUBLISHED, last_call_in_days=-10)


@given("published meetings whose last calls were 30, 10 and 20 days ago")
def published_meetings_in_mixed_order(db_session: Session) -> None:
    for days_ago in (30, 10, 20):
        save_relative_meeting(db_session, MeetingStatus.PUBLISHED, -days_ago, f"Junta {days_ago} days ago")


@given("a document added after the meeting")
def late_document(db_session: Session, meeting: Meeting) -> None:
    db_session.add(
        Document(
            meeting_id=meeting.id,
            title="Acta",
            file_path="uploads/minutes.pdf",
            uploaded_at=datetime.now(UTC) + timedelta(days=1),
        )
    )
    db_session.commit()
    db_session.expire_all()


@when(parsers.parse('the phase is calculated on "{now}" Madrid time'), target_fixture="phase")
def calculate_phase(meeting: Meeting, now: str) -> MeetingPhase:
    return meeting_service.get_meeting_phase(meeting, madrid_moment(now))


@when(parsers.parse('a "{role}" requests the meetings in phase "{phase}"'), target_fixture="response")
def request_meetings_in_phase(client, auth_headers, role: str, phase: str):
    return client.get(MEETINGS_PATH, params={"phase": phase}, headers=auth_headers(UserRole(role)))


@when(parsers.parse('a "{role}" requests all the meetings'), target_fixture="response")
def request_all_meetings(client, auth_headers, role: str):
    return client.get(MEETINGS_PATH, headers=auth_headers(UserRole(role)))


@when(parsers.parse('a "{role}" requests that meeting'), target_fixture="response")
def request_that_meeting(client, auth_headers, role: str, meeting: Meeting):
    return client.get(f"{MEETINGS_PATH}/{meeting.id}", headers=auth_headers(UserRole(role)))


@when(parsers.parse('a "{role}" requests the meeting {meeting_id:d}'), target_fixture="response")
def request_meeting_by_id(client, auth_headers, role: str, meeting_id: int):
    return client.get(f"{MEETINGS_PATH}/{meeting_id}", headers=auth_headers(UserRole(role)))


@when("the meetings are requested without a token", target_fixture="response")
def request_without_token(client):
    return client.get(MEETINGS_PATH)


@then(parsers.parse('the phase is "{expected_phase}"'))
def check_phase(phase: MeetingPhase, expected_phase: str) -> None:
    assert phase == MeetingPhase(expected_phase)


@then(parsers.parse('the meeting titles are "{titles}"'))
def check_titles(response, titles: str) -> None:
    assert [meeting["title"] for meeting in response.json()] == titles.split(", ")


@then(parsers.parse('the meeting phases are "{phases}"'))
def check_phases(response, phases: str) -> None:
    assert [meeting["phase"] for meeting in response.json()] == phases.split(", ")


@then("no meetings are returned")
def check_no_meetings(response) -> None:
    assert response.json() == []


@then("the meeting is historic and shows its documents in upload order")
def check_detail(response) -> None:
    body = response.json()
    assert body["phase"] == "historic"
    assert [document["title"] for document in body["documents"]] == ["Orden del día", "Acta"]
    assert "file_path" not in body["documents"][0]
    assert [call["call_number"] for call in body["calls"]] == [1, 2]


@then("the listed meeting shows its documents in upload order")
def check_listed_documents(response) -> None:
    documents = response.json()[0]["documents"]
    assert [document["title"] for document in documents] == ["Orden del día", "Acta"]
    assert set(documents[0]) == {"id", "title", "uploaded_at"}
