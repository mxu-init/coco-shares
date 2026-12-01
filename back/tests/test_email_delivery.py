import smtplib
from dataclasses import dataclass, field
from email.message import EmailMessage

import pytest
from pytest_bdd import given, parsers, scenarios, then, when

from app.core.config import settings
from app.core.exceptions import EmailDeliveryError
from app.services import email_service
from app.services.email_service import MESSAGE_TOO_LARGE_CODE, EmailAttachment

scenarios("email_delivery.feature")

SMTP_HOST = "smtp.example.com"
SMTP_FROM = "portal@example.com"
EMAIL_SUBJECT = "Boletín de representación"
EMAIL_BODY = "Se adjunta el boletín de representación firmado."
PDF_CONTENT = b"%PDF-1.4 test content"


@dataclass
class FakeMailServer:
    sent_messages: list[EmailMessage] = field(default_factory=list)
    rejection: smtplib.SMTPException | None = None

    def connect(self, host: str, port: int, timeout: int) -> "FakeSmtpConnection":
        return FakeSmtpConnection(self)


@dataclass
class FakeSmtpConnection:
    mail_server: FakeMailServer

    def __enter__(self) -> "FakeSmtpConnection":
        return self

    def __exit__(self, *_: object) -> None:
        return None

    def starttls(self, context: object) -> None:
        return None

    def login(self, user: str, password: str) -> None:
        return None

    def send_message(self, message: EmailMessage) -> None:
        if self.mail_server.rejection is not None:
            raise self.mail_server.rejection
        self.mail_server.sent_messages.append(message)


@pytest.fixture
def mail_server(monkeypatch) -> FakeMailServer:
    fake_mail_server = FakeMailServer()
    monkeypatch.setattr(email_service.smtplib, "SMTP", fake_mail_server.connect)
    return fake_mail_server


@given("the mail server is configured")
def configure_mail_server(monkeypatch, mail_server) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", SMTP_HOST)
    monkeypatch.setattr(settings, "SMTP_FROM", SMTP_FROM)
    monkeypatch.setattr(settings, "SMTP_USER", "")


@given("the mail server is not configured")
def remove_mail_server(monkeypatch) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", "")


@given("the mail server rejects messages that are too large")
def reject_large_messages(mail_server) -> None:
    mail_server.rejection = smtplib.SMTPSenderRefused(MESSAGE_TOO_LARGE_CODE, b"Message too large", SMTP_FROM)


@when(
    parsers.parse('an email with the attachment "{filename}" is sent to "{recipient}"'),
    target_fixture="delivery_error",
)
def send_email_with_attachment(filename: str, recipient: str) -> EmailDeliveryError | None:
    return attempt_delivery(recipient, filename)


@when(
    parsers.parse('an email with the attachment "{filename}" is sent without a recipient'),
    target_fixture="delivery_error",
)
def send_email_without_recipient(filename: str) -> EmailDeliveryError | None:
    return attempt_delivery("", filename)


def attempt_delivery(recipient: str, filename: str) -> EmailDeliveryError | None:
    attachment = EmailAttachment(filename=filename, content=PDF_CONTENT)
    try:
        email_service.send_email(recipient, EMAIL_SUBJECT, EMAIL_BODY, [attachment])
    except EmailDeliveryError as error:
        return error
    return None


@then(parsers.parse('the mail server receives one email for "{recipient}"'))
def check_email_received(mail_server, delivery_error, recipient: str) -> None:
    assert delivery_error is None
    assert [message["To"] for message in mail_server.sent_messages] == [recipient]


@then(parsers.parse('the email has the attachment "{filename}" as a PDF'))
def check_pdf_attachment(mail_server, filename: str) -> None:
    attachments = list(mail_server.sent_messages[0].iter_attachments())
    assert [(item.get_filename(), item.get_content_type(), item.get_content()) for item in attachments] == [
        (filename, "application/pdf", PDF_CONTENT)
    ]


@then(parsers.parse('the delivery fails with "{message}"'))
def check_delivery_error(delivery_error, message: str) -> None:
    assert delivery_error is not None
    assert delivery_error.message == message


@then("the mail server receives no email")
def check_no_email(mail_server) -> None:
    assert mail_server.sent_messages == []
