from datetime import UTC, datetime, time
from typing import BinaryIO
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import RepresentationFormStatus
from app.core.exceptions import (
    ConflictError,
    EmailDeliveryError,
    NotFoundError,
    PayloadTooLargeError,
    PermissionDeniedError,
)
from app.models.app_user_model import AppUser
from app.models.meeting_model import Meeting
from app.models.representation_form_model import RepresentationForm
from app.models.shareholder_model import Shareholder
from app.repositories import meeting_repository, representation_form_repository
from app.schemas.representation_form_schema import MyRepresentationFormRead, ReceivedRepresentationFormRead
from app.services import email_service, file_storage_service
from app.services.email_service import EmailAttachment
from app.services.meeting_service import MEETING_NOT_FOUND_MESSAGE, start_of_madrid_day

ATTACHMENT_FILENAME = "boletin_representacion.pdf"
NOT_SHAREHOLDER_MESSAGE = "Solo los accionistas pueden enviar el boletín de representación"
NOT_CURRENT_MEETING_MESSAGE = "Solo se puede enviar el boletín de representación de la junta vigente"
DEADLINE_PASSED_MESSAGE = "El plazo para enviar el boletín de representación ha terminado"
ALREADY_SENT_MESSAGE = "El boletín de representación de esta junta ya se ha enviado"
CURRENT_MEETING_NOT_FOUND_MESSAGE = "No se ha encontrado la junta vigente"


def list_received_representation_forms(db: Session, meeting_id: int) -> list[ReceivedRepresentationFormRead]:
    if not meeting_repository.exists(db, meeting_id):
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)
    representation_forms = representation_form_repository.find_by_meeting(db, meeting_id)
    return [build_received_representation_form(representation_form) for representation_form in representation_forms]


def build_received_representation_form(representation_form: RepresentationForm) -> ReceivedRepresentationFormRead:
    return ReceivedRepresentationFormRead(
        id=representation_form.id,
        shareholder_id=representation_form.shareholder_id,
        shareholder_name=full_name(representation_form.shareholder.user),
        sent_to=representation_form.sent_to,
        sent_at=representation_form.sent_at,
        status=representation_form.status,
    )


def get_my_representation_form(db: Session, meeting_id: int, user: AppUser) -> MyRepresentationFormRead:
    shareholder = find_user_shareholder(user)
    now = datetime.now(UTC)
    meeting = find_current_meeting(db, meeting_id, now)
    if meeting is None:
        raise NotFoundError(CURRENT_MEETING_NOT_FOUND_MESSAGE)
    representation_form = representation_form_repository.find_by_meeting_and_shareholder(
        db, meeting.id, shareholder.id
    )
    status = representation_form.status if representation_form is not None else None
    deadline = submission_deadline(meeting)
    return MyRepresentationFormRead(
        meeting_id=meeting.id,
        status=status,
        sent_at=representation_form.sent_at if representation_form is not None else None,
        deadline=deadline,
        can_submit=now < deadline and status != RepresentationFormStatus.SENT,
    )


def send_representation_form(db: Session, meeting_id: int, user: AppUser, file: BinaryIO) -> RepresentationForm:
    shareholder = find_user_shareholder(user)
    meeting = find_open_meeting(db, meeting_id)
    representation_form = find_or_prepare_form(db, meeting, shareholder)
    pdf_content = read_pdf(file)
    return deliver_representation_form(db, representation_form, meeting, user, pdf_content)


def read_pdf(file: BinaryIO) -> bytes:
    file_storage_service.ensure_pdf_signature(file)
    content = file.read(settings.MAX_FILE_SIZE_BYTES + 1)
    if len(content) > settings.MAX_FILE_SIZE_BYTES:
        raise PayloadTooLargeError(file_storage_service.build_file_too_large_message())
    return content


def find_user_shareholder(user: AppUser) -> Shareholder:
    if user.shareholder is None:
        raise PermissionDeniedError(NOT_SHAREHOLDER_MESSAGE)
    return user.shareholder


def find_current_meeting(db: Session, meeting_id: int, now: datetime) -> Meeting | None:
    meeting = meeting_repository.find_current(db, start_of_madrid_day(now))
    return meeting if meeting is not None and meeting.id == meeting_id else None


def find_open_meeting(db: Session, meeting_id: int) -> Meeting:
    now = datetime.now(UTC)
    meeting = find_current_meeting(db, meeting_id, now)
    if meeting is None:
        raise ConflictError(NOT_CURRENT_MEETING_MESSAGE)
    if now >= submission_deadline(meeting):
        raise ConflictError(DEADLINE_PASSED_MESSAGE)
    return meeting


def submission_deadline(meeting: Meeting) -> datetime:
    meeting_timezone = ZoneInfo(settings.APP_TIMEZONE)
    first_call = min(meeting.calls, key=lambda call: call.call_number)
    meeting_day = as_utc(first_call.starts_at).astimezone(meeting_timezone).date()
    return datetime.combine(meeting_day, time.min, tzinfo=meeting_timezone)


def as_utc(moment: datetime) -> datetime:
    return moment if moment.tzinfo is not None else moment.replace(tzinfo=UTC)


def find_or_prepare_form(db: Session, meeting: Meeting, shareholder: Shareholder) -> RepresentationForm:
    representation_form = representation_form_repository.find_by_meeting_and_shareholder(
        db, meeting.id, shareholder.id
    )
    if representation_form is None:
        return RepresentationForm(meeting_id=meeting.id, shareholder_id=shareholder.id)
    if representation_form.status == RepresentationFormStatus.SENT:
        raise ConflictError(ALREADY_SENT_MESSAGE)
    return representation_form


def deliver_representation_form(
    db: Session,
    representation_form: RepresentationForm,
    meeting: Meeting,
    user: AppUser,
    pdf_content: bytes,
) -> RepresentationForm:
    representation_form.sent_to = settings.REPRESENTATION_EMAIL
    representation_form.sent_at = datetime.now(UTC)
    attachment = EmailAttachment(filename=ATTACHMENT_FILENAME, content=pdf_content)
    try:
        email_service.send_email(
            representation_form.sent_to,
            email_subject(meeting, user),
            email_body(meeting, user),
            [attachment],
        )
    except EmailDeliveryError:
        representation_form.status = RepresentationFormStatus.FAILED
        representation_form_repository.save(db, representation_form)
        raise
    representation_form.status = RepresentationFormStatus.SENT
    return representation_form_repository.save(db, representation_form)


def email_subject(meeting: Meeting, user: AppUser) -> str:
    return f"Boletín de representación · {meeting.title} · {full_name(user)}"


def email_body(meeting: Meeting, user: AppUser) -> str:
    return (
        "Se adjunta el boletín de representación firmado.\n\n"
        f"Accionista: {full_name(user)}\n"
        f"Email: {user.email}\n"
        f"Junta: {meeting.title}\n"
    )


def full_name(user: AppUser) -> str:
    return " ".join(part for part in (user.first_name, user.last_name) if part)
