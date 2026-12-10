import smtplib
from dataclasses import dataclass, field
from email.message import EmailMessage


@dataclass
class FakeMailServer:
    sent_messages: list[EmailMessage] = field(default_factory=list)
    rejection: smtplib.SMTPException | None = None
    refused_recipients: set[str] = field(default_factory=set)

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
        recipient = message["To"]
        if recipient in self.mail_server.refused_recipients:
            raise smtplib.SMTPRecipientsRefused({recipient: (550, b"Mailbox unavailable")})
        self.mail_server.sent_messages.append(message)
