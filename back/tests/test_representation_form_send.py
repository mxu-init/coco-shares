from datetime import UTC, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingStatus, MeetingType, RepresentationFormStatus, UserRole
from app.core.security import create_access_token
from app.models import AppUser, Meeting, MeetingCall, RepresentationForm, Shareholder
from app.services import email_service
from app.services.representation_form_service import full_name
from tests.fake_mail_server import FakeMailServer

scenarios(
    "representation_form_send.feature",
    "representation_form_status.feature",
    "representation_form_list.feature",
)

REPRESENTATION_EMAIL = "juntas@example.com"
PDF_CONTENT = b"%PDF-1.4 signed representation form"
NOT_PDF_CONTENT = b"this is not a pdf"
PENDING_STATUS = "pending"
MISSING_MEETING_ID = 999999


@pytest.fixture
def mail_server(monkeypatch) -> FakeMailServer:
    fake_mail_server = FakeMailServer()
    monkeypatch.setattr(email_service.smtplib, "SMTP", fake_mail_server.connect)
    return fake_mail_server


def add_meeting(db_session: Session, first_call_at: datetime, status: MeetingStatus) -> Meeting:
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title="Junta General Ordinaria",
        announcement="Anuncio de prueba",
        legal_terms="Marco legal de prueba",
        status=status,
        published_at=datetime.now(UTC),
    )
    meeting.calls = [
        MeetingCall(call_number=1, starts_at=first_call_at, location="Madrid"),
        MeetingCall(call_number=2, starts_at=first_call_at + timedelta(days=1), location="Madrid"),
    ]
    db_session.add(meeting)
    db_session.commit()
    return meeting


def add_shareholder(db_session: Session, create_user, role: UserRole = UserRole.USER) -> AppUser:
    user = create_user(role)
    user.shareholder = Shareholder(
        shares_count=100,
        shares_percentage=Decimal("1.0000"),
        share_capital=Decimal("100.00"),
    )
    db_session.commit()
    return user


def add_representation_form(db_session: Session, meeting: Meeting, user: AppUser, status: str) -> None:
    db_session.add(
        RepresentationForm(
            meeting_id=meeting.id,
            shareholder_id=user.shareholder.id,
            sent_to=REPRESENTATION_EMAIL,
            status=RepresentationFormStatus(status),
        )
    )
    db_session.commit()


def form_path(meeting: Meeting) -> str:
    return f"/api/v1/meetings/{meeting.id}/representation-forms"


def headers_for(user: AppUser) -> dict[str, str]:
    token = create_access_token(subject=str(user.id), role=user.role)
    return {"Authorization": f"Bearer {token}"}


def pdf_upload(content: bytes) -> dict[str, tuple[str, bytes, str]]:
    return {"file": ("boletin.pdf", content, "application/pdf")}


@given("the mail server is configured")
def configure_mail_server(monkeypatch, mail_server) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(settings, "SMTP_FROM", "portal@example.com")
    monkeypatch.setattr(settings, "SMTP_USER", "")
    monkeypatch.setattr(settings, "REPRESENTATION_EMAIL", REPRESENTATION_EMAIL)


@given("the representation email is not configured")
def remove_representation_email(monkeypatch) -> None:
    monkeypatch.setattr(settings, "REPRESENTATION_EMAIL", "")


@given(parsers.parse("the maximum file size is {size:d} bytes"))
def limit_file_size(monkeypatch, size: int) -> None:
    monkeypatch.setattr(settings, "MAX_FILE_SIZE_BYTES", size)


@given("a shareholder is logged in", target_fixture="shareholder_user")
def logged_in_shareholder(db_session: Session, create_user) -> AppUser:
    return add_shareholder(db_session, create_user)


@given(parsers.parse('a "{role}" with a shareholder record is logged in'), target_fixture="shareholder_user")
def logged_in_staff_shareholder(db_session: Session, create_user, role: str) -> AppUser:
    return add_shareholder(db_session, create_user, UserRole(role))


@given(parsers.parse("a current meeting whose first call is in {days:d} days"), target_fixture="meeting")
def current_meeting_in_days(db_session: Session, days: int) -> Meeting:
    return add_meeting(db_session, datetime.now(UTC) + timedelta(days=days), MeetingStatus.PUBLISHED)


@given("a current meeting whose first call is today", target_fixture="meeting")
def current_meeting_today(db_session: Session) -> Meeting:
    meeting_timezone = ZoneInfo(settings.APP_TIMEZONE)
    today = datetime.now(meeting_timezone).date()
    last_moment_of_today = datetime.combine(today, time.max, tzinfo=meeting_timezone).replace(microsecond=0)
    return add_meeting(db_session, last_moment_of_today.astimezone(UTC), MeetingStatus.PUBLISHED)


@given("a current meeting whose calls took place earlier today", target_fixture="meeting")
def current_meeting_held_earlier_today(db_session: Session) -> Meeting:
    meeting_timezone = ZoneInfo(settings.APP_TIMEZONE)
    start_of_today = datetime.combine(datetime.now(meeting_timezone).date(), time.min, tzinfo=meeting_timezone)
    first_call_at = start_of_today.astimezone(UTC) + timedelta(seconds=1)
    meeting = add_meeting(db_session, first_call_at, MeetingStatus.PUBLISHED)
    meeting.calls[1].starts_at = first_call_at + timedelta(seconds=1)
    db_session.commit()
    return meeting


@given("a meeting whose calls have already passed", target_fixture="meeting")
def passed_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, datetime.now(UTC) - timedelta(days=10), MeetingStatus.PUBLISHED)


@given(parsers.parse('the shareholder already has a representation form with the status "{status}"'))
def existing_representation_form(db_session: Session, shareholder_user: AppUser, meeting: Meeting, status: str) -> None:
    add_representation_form(db_session, meeting, shareholder_user, status)


@given(
    parsers.parse('another shareholder already has a representation form with the status "{status}"'),
    target_fixture="other_shareholder_user",
)
def other_shareholder_form(db_session: Session, create_user, meeting: Meeting, status: str) -> AppUser:
    other_shareholder_user = add_shareholder(db_session, create_user)
    add_representation_form(db_session, meeting, other_shareholder_user, status)
    return other_shareholder_user


@when("the shareholder sends a signed PDF for that meeting", target_fixture="response")
def send_signed_pdf(client, shareholder_user: AppUser, meeting: Meeting):
    return client.post(form_path(meeting), files=pdf_upload(PDF_CONTENT), headers=headers_for(shareholder_user))


@when("the shareholder sends a file that is not a PDF", target_fixture="response")
def send_not_pdf(client, shareholder_user: AppUser, meeting: Meeting):
    return client.post(form_path(meeting), files=pdf_upload(NOT_PDF_CONTENT), headers=headers_for(shareholder_user))


@when("a user without shareholder record sends a signed PDF for that meeting", target_fixture="response")
def send_without_shareholder_record(client, create_user, meeting: Meeting):
    user = create_user(UserRole.USER)
    return client.post(form_path(meeting), files=pdf_upload(PDF_CONTENT), headers=headers_for(user))


@when(parsers.parse('a "{role}" sends a signed PDF for that meeting'), target_fixture="response")
def send_with_role(client, auth_headers, meeting: Meeting, role: str):
    return client.post(form_path(meeting), files=pdf_upload(PDF_CONTENT), headers=auth_headers(UserRole(role)))


@when("the shareholder checks the representation form of that meeting", target_fixture="response")
def check_my_form(client, shareholder_user: AppUser, meeting: Meeting):
    return client.get(f"{form_path(meeting)}/me", headers=headers_for(shareholder_user))


@when("a user without shareholder record checks the representation form of that meeting", target_fixture="response")
def check_without_shareholder_record(client, create_user, meeting: Meeting):
    return client.get(f"{form_path(meeting)}/me", headers=headers_for(create_user(UserRole.USER)))


@then(parsers.parse('the representation form status is "{status}"'))
def check_form_status(response, status: str) -> None:
    expected_status = None if status == PENDING_STATUS else status
    assert response.json()["status"] == expected_status


@then("the shareholder can submit the representation form")
def check_can_submit(response) -> None:
    assert response.json()["can_submit"] is True


@then("the shareholder cannot submit the representation form")
def check_cannot_submit(response) -> None:
    assert response.json()["can_submit"] is False


@then("the deadline is the start of the day of the first call")
def check_deadline(response, meeting: Meeting) -> None:
    meeting_timezone = ZoneInfo(settings.APP_TIMEZONE)
    first_call_day = meeting.calls[0].starts_at.astimezone(meeting_timezone).date()
    expected_deadline = datetime.combine(first_call_day, time.min, tzinfo=meeting_timezone)
    assert datetime.fromisoformat(response.json()["deadline"]) == expected_deadline


@then(parsers.parse('the representation form is registered as "{status}"'))
def check_registered_form(db_session: Session, status: str) -> None:
    representation_forms = db_session.scalars(select(RepresentationForm)).all()
    assert [form.status for form in representation_forms] == [RepresentationFormStatus(status)]


@then("no representation form is registered")
def check_no_form(db_session: Session) -> None:
    assert db_session.scalars(select(RepresentationForm)).all() == []


@then("the company receives the PDF by email")
def check_email_with_pdf(mail_server: FakeMailServer) -> None:
    assert [message["To"] for message in mail_server.sent_messages] == [REPRESENTATION_EMAIL]
    attachments = list(mail_server.sent_messages[0].iter_attachments())
    assert [attachment.get_content() for attachment in attachments] == [PDF_CONTENT]


@then("the company receives no email")
def check_no_email(mail_server: FakeMailServer) -> None:
    assert mail_server.sent_messages == []


@when(parsers.parse('a "{role}" lists the representation forms of that meeting'), target_fixture="response")
def list_forms_with_role(client, auth_headers, meeting: Meeting, role: str):
    return client.get(form_path(meeting), headers=auth_headers(UserRole(role)))


@when(
    parsers.parse('a "{role}" lists the representation forms of a meeting that does not exist'),
    target_fixture="response",
)
def list_forms_of_missing_meeting(client, auth_headers, role: str):
    missing_meeting_path = f"/api/v1/meetings/{MISSING_MEETING_ID}/representation-forms"
    return client.get(missing_meeting_path, headers=auth_headers(UserRole(role)))


@when("the shareholder lists the representation forms of that meeting", target_fixture="response")
def list_forms_as_shareholder(client, shareholder_user: AppUser, meeting: Meeting):
    return client.get(form_path(meeting), headers=headers_for(shareholder_user))


@then(
    parsers.parse(
        'the list shows the shareholder with the status "{status}" '
        'and the other shareholder with the status "{other_status}"'
    )
)
def check_received_forms(
    response, shareholder_user: AppUser, other_shareholder_user: AppUser, status: str, other_status: str
) -> None:
    received_forms = {(form["shareholder_name"], form["status"]) for form in response.json()}
    assert received_forms == {
        (full_name(shareholder_user), status),
        (full_name(other_shareholder_user), other_status),
    }


@then("the list of representation forms is empty")
def check_empty_list(response) -> None:
    assert response.json() == []
