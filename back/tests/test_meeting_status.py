from datetime import UTC, datetime, timedelta
from decimal import Decimal

from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, MeetingType, RepresentationFormStatus, UserRole
from app.models import AppUser, Meeting, MeetingCall, RepresentationForm, Shareholder

scenarios("meeting_status.feature")

MEETINGS_PATH = "/api/v1/meetings"
MISSING_MEETING_ID = 999
FUTURE_DAYS = 30
PAST_DAYS = -10


def add_meeting(
    db_session: Session,
    *,
    status: MeetingStatus,
    first_call_in_days: int,
    announcement: str = "Anuncio de prueba",
) -> Meeting:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title="Junta General Ordinaria",
        announcement=announcement,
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


@given("a draft meeting with the first call in the future", target_fixture="meeting")
def draft_meeting_in_future(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=FUTURE_DAYS)


@given("a draft meeting with the first call in the past", target_fixture="meeting")
def draft_meeting_in_past(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=PAST_DAYS)


@given("a draft meeting without announcement", target_fixture="meeting")
def draft_meeting_without_announcement(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.DRAFT, first_call_in_days=FUTURE_DAYS, announcement="")


@given("a current published meeting", target_fixture="meeting")
def current_published_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=FUTURE_DAYS)


@given("a published meeting whose calls have already passed", target_fixture="meeting")
def past_published_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, status=MeetingStatus.PUBLISHED, first_call_in_days=PAST_DAYS)


@given("a current published meeting with a representation form", target_fixture="meeting")
def current_meeting_with_form(db_session: Session, create_user) -> Meeting:
    meeting = current_published_meeting(db_session)
    user: AppUser = create_user(UserRole.USER)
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


@given("the meeting is reloaded from the database")
def reload_meeting(db_session: Session) -> None:
    db_session.expire_all()


@when(parsers.parse('a "{role}" changes the meeting status to "{status}"'), target_fixture="response")
def change_status(client, auth_headers, meeting: Meeting, role: str, status: str):
    return client.patch(
        f"{MEETINGS_PATH}/{meeting.id}/status", json={"status": status}, headers=auth_headers(UserRole(role))
    )


@when(parsers.parse('a "{role}" changes the status of a meeting that does not exist'), target_fixture="response")
def change_missing_meeting_status(client, auth_headers, role: str):
    return client.patch(
        f"{MEETINGS_PATH}/{MISSING_MEETING_ID}/status",
        json={"status": MeetingStatus.PUBLISHED},
        headers=auth_headers(UserRole(role)),
    )


@then("the meeting is published with its publication date")
def check_published(response) -> None:
    body = response.json()
    assert body["status"] == MeetingStatus.PUBLISHED
    assert body["published_at"] is not None


@then("the meeting is a draft without publication date")
def check_draft(response) -> None:
    body = response.json()
    assert body["status"] == MeetingStatus.DRAFT
    assert body["published_at"] is None


@then("the meeting keeps its representation form")
def check_form_kept(db_session: Session, meeting: Meeting) -> None:
    forms = db_session.scalars(select(RepresentationForm).where(RepresentationForm.meeting_id == meeting.id)).all()
    assert len(forms) == 1
