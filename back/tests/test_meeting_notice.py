from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingStatus, MeetingType, UserRole
from app.models import AppUser, Meeting, MeetingCall, Shareholder
from app.services import email_service
from tests.fake_mail_server import FakeMailServer

scenarios("meeting_notice.feature")

MEETINGS_PATH = "/api/v1/meetings"
NOTICE_RECIPIENTS_PATH = f"{MEETINGS_PATH}/notice-recipients"
NOTICE = {"subject": "Convocatoria de la Junta General Ordinaria", "body": "Estimado socio: le convocamos a la junta."}
FUTURE_DAYS = 30


def add_meeting(db_session: Session, status: MeetingStatus) -> Meeting:
    now = datetime.now(UTC)
    meeting = Meeting(
        type=MeetingType.ORDINARY,
        title="Junta General Ordinaria",
        announcement="Anuncio de prueba",
        legal_terms="Marco legal de prueba",
        status=status,
        published_at=now if status == MeetingStatus.PUBLISHED else None,
        calls=[MeetingCall(call_number=1, starts_at=now + timedelta(days=FUTURE_DAYS), location="Madrid")],
    )
    db_session.add(meeting)
    db_session.commit()
    return meeting


def add_shareholder(db_session: Session, user: AppUser) -> AppUser:
    user.shareholder = Shareholder(shares_count=100, shares_percentage=Decimal("1.0000"), share_capital=Decimal("100.00"))
    db_session.commit()
    return user


def publish(client, auth_headers, meeting: Meeting, role: str, notice: dict | None):
    body = {"status": "published"} if notice is None else {"status": "published", "notice": notice}
    return client.patch(f"{MEETINGS_PATH}/{meeting.id}/status", json=body, headers=auth_headers(UserRole(role)))


@pytest.fixture
def mail_server(monkeypatch) -> FakeMailServer:
    fake_mail_server = FakeMailServer()
    monkeypatch.setattr(email_service.smtplib, "SMTP", fake_mail_server.connect)
    return fake_mail_server


@given("the mail server is configured")
def configure_mail_server(monkeypatch, mail_server) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(settings, "SMTP_FROM", "portal@example.com")
    monkeypatch.setattr(settings, "SMTP_USER", "")


@given("the mail server is not configured")
def remove_mail_server(monkeypatch) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", "")


@given(
    "two active shareholders, an inactive shareholder and a user without shareholder record",
    target_fixture="active_shareholders",
)
def add_users(db_session: Session, create_user) -> list[AppUser]:
    active_shareholders = [add_shareholder(db_session, create_user(UserRole.USER)) for _ in range(2)]
    add_shareholder(db_session, create_user(UserRole.USER, is_active=False))
    create_user(UserRole.MANAGER)
    return active_shareholders


@given("the mail server refuses the first active shareholder")
def refuse_first_shareholder(mail_server: FakeMailServer, active_shareholders: list[AppUser]) -> None:
    mail_server.refused_recipients.add(active_shareholders[0].email)


@given("a draft meeting with the first call in the future", target_fixture="meeting")
def draft_meeting(db_session: Session) -> Meeting:
    return add_meeting(db_session, MeetingStatus.DRAFT)


@given("another meeting is current")
def other_current_meeting(db_session: Session) -> None:
    add_meeting(db_session, MeetingStatus.PUBLISHED)


@when(parsers.parse('a "{role}" publishes the meeting with the notice'), target_fixture="response")
def publish_with_notice(client, auth_headers, meeting: Meeting, role: str):
    return publish(client, auth_headers, meeting, role, NOTICE)


@when(parsers.parse('a "{role}" publishes the meeting without the notice'), target_fixture="response")
def publish_without_notice(client, auth_headers, meeting: Meeting, role: str):
    return publish(client, auth_headers, meeting, role, None)


@when(parsers.parse('a "{role}" publishes the meeting with a notice without subject'), target_fixture="response")
def publish_with_notice_without_subject(client, auth_headers, meeting: Meeting, role: str):
    return publish(client, auth_headers, meeting, role, {**NOTICE, "subject": " "})


@when(parsers.parse('a "{role}" unpublishes the meeting with the notice'), target_fixture="response")
def unpublish_with_notice(client, auth_headers, meeting: Meeting, role: str):
    return client.patch(
        f"{MEETINGS_PATH}/{meeting.id}/status",
        json={"status": "draft", "notice": NOTICE},
        headers=auth_headers(UserRole(role)),
    )


@when(parsers.parse('a "{role}" requests the number of notice recipients'), target_fixture="response")
def request_notice_recipients(client, auth_headers, role: str):
    return client.get(NOTICE_RECIPIENTS_PATH, headers=auth_headers(UserRole(role)))


@then("the meeting is published")
def check_published(response) -> None:
    assert response.json()["status"] == MeetingStatus.PUBLISHED.value


@then("the notice is emailed to the active shareholders only")
def check_notice_emails(mail_server: FakeMailServer, active_shareholders: list[AppUser]) -> None:
    assert [message["To"] for message in mail_server.sent_messages] == [user.email for user in active_shareholders]
    for message in mail_server.sent_messages:
        assert message["Subject"] == NOTICE["subject"]
        assert message.get_content().strip() == NOTICE["body"]


@then("the notice delivery reports 2 recipients and no failures")
def check_delivery_without_failures(response) -> None:
    assert response.json()["notice_delivery"] == {"recipient_count": 2, "failed_recipients": []}


@then("the notice delivery reports 2 recipients and the first active shareholder as failed")
def check_delivery_with_refused_recipient(response, active_shareholders: list[AppUser]) -> None:
    assert response.json()["notice_delivery"] == {
        "recipient_count": 2,
        "failed_recipients": [active_shareholders[0].email],
    }


@then("the notice delivery reports every active shareholder as failed")
def check_delivery_all_failed(response, active_shareholders: list[AppUser]) -> None:
    assert response.json()["notice_delivery"] == {
        "recipient_count": 2,
        "failed_recipients": [user.email for user in active_shareholders],
    }


@then("no email is sent")
def check_no_email(mail_server: FakeMailServer) -> None:
    assert mail_server.sent_messages == []


@then("the response has no notice delivery")
def check_no_notice_delivery(response) -> None:
    assert response.json()["notice_delivery"] is None


@then(parsers.parse("the number of notice recipients is {count:d}"))
def check_recipient_count(response, count: int) -> None:
    assert response.json() == {"count": count}
