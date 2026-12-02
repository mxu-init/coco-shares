import logging
import smtplib
import ssl
from collections.abc import Sequence
from dataclasses import dataclass
from email.message import EmailMessage

from app.core.config import settings
from app.core.exceptions import EmailDeliveryError

PDF_MAIN_TYPE = "application"
PDF_SUB_TYPE = "pdf"
MESSAGE_TOO_LARGE_CODE = 552

SERVER_NOT_CONFIGURED_MESSAGE = "El servidor de correo no está configurado"
RECIPIENT_NOT_CONFIGURED_MESSAGE = "No hay ningún destinatario configurado"
ATTACHMENT_TOO_LARGE_MESSAGE = "El archivo es demasiado grande para enviarlo por correo. Suba un PDF más ligero"

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class EmailAttachment:
    filename: str
    content: bytes
    main_type: str = PDF_MAIN_TYPE
    sub_type: str = PDF_SUB_TYPE


def send_email(recipient: str, subject: str, body: str, attachments: Sequence[EmailAttachment] = ()) -> None:
    ensure_email_can_be_sent(recipient)
    message = build_email(recipient, subject, body, attachments)
    try:
        deliver(message)
    except smtplib.SMTPException as error:
        logger.warning("Email delivery failed: %s", error)
        raise EmailDeliveryError(delivery_error_message(error)) from error
    except OSError as error:
        logger.warning("Mail server unreachable: %s", error)
        raise EmailDeliveryError() from error


def ensure_email_can_be_sent(recipient: str) -> None:
    if not settings.SMTP_HOST or not settings.SMTP_FROM:
        logger.warning("Email delivery skipped: SMTP_HOST or SMTP_FROM is empty")
        raise EmailDeliveryError(SERVER_NOT_CONFIGURED_MESSAGE)
    if not recipient.strip():
        logger.warning("Email delivery skipped: recipient is empty")
        raise EmailDeliveryError(RECIPIENT_NOT_CONFIGURED_MESSAGE)


def build_email(recipient: str, subject: str, body: str, attachments: Sequence[EmailAttachment]) -> EmailMessage:
    message = EmailMessage()
    message["From"] = settings.SMTP_FROM
    message["To"] = recipient.strip()
    message["Subject"] = subject
    message.set_content(body)
    for attachment in attachments:
        message.add_attachment(
            attachment.content,
            maintype=attachment.main_type,
            subtype=attachment.sub_type,
            filename=attachment.filename,
        )
    return message


def deliver(message: EmailMessage) -> None:
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=settings.SMTP_TIMEOUT_SECONDS) as server:
        if settings.SMTP_USE_TLS:
            server.starttls(context=ssl.create_default_context())
        if settings.SMTP_USER:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.send_message(message)


def delivery_error_message(error: smtplib.SMTPException) -> str | None:
    is_too_large = isinstance(error, smtplib.SMTPResponseException) and error.smtp_code == MESSAGE_TOO_LARGE_CODE
    return ATTACHMENT_TOO_LARGE_MESSAGE if is_too_large else None
