import logging
from datetime import UTC, datetime, time
from pathlib import Path, PurePosixPath
from zoneinfo import ZoneInfo

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingPhase, MeetingStatus, PageKey, UserRole
from app.core.exceptions import ConflictError, InvalidDataError, NotFoundError, PayloadTooLargeError
from app.models.app_user_model import AppUser
from app.models.document_model import Document
from app.models.meeting_call_model import FIRST_CALL_NUMBER, SECOND_CALL_NUMBER, MeetingCall
from app.models.meeting_model import Meeting
from app.models.page_content_model import PageContent
from app.repositories import app_user_repository, document_repository, meeting_repository, page_content_repository
from app.services import email_service, file_storage_service
from app.schemas.meeting_schema import (
    SECOND_CALL_NOT_AFTER_FIRST_MESSAGE,
    MeetingCallCreate,
    MeetingCreate,
    MeetingDefaultTextsRead,
    MeetingDetailRead,
    MeetingNoticeCreate,
    MeetingStatusRead,
    MeetingStatusUpdate,
    MeetingSummaryRead,
    MeetingUpdate,
    NoticeDeliveryRead,
    NoticeRecipientsRead,
)

logger = logging.getLogger(__name__)

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"
REPRESENTATION_TEMPLATE_TITLE = "Boletín de representación (en blanco)"
MEETING_NOT_FOUND_MESSAGE = "Junta no encontrada"
MADRID_TIME_ZONE = ZoneInfo("Europe/Madrid")
DRAFT_VIEWER_ROLES = (UserRole.ADMIN, UserRole.MANAGER)
EMPTY_TEXT = ""
MEETING_ALREADY_IN_STATUS_MESSAGES = {
    MeetingStatus.PUBLISHED: "La junta ya está publicada",
    MeetingStatus.DRAFT: "La junta ya está en borrador",
}
EMPTY_ANNOUNCEMENT_MESSAGE = "El anuncio de la junta no puede estar vacío"
EMPTY_LEGAL_TERMS_MESSAGE = "Los términos legales no pueden estar vacíos"
FIRST_CALL_NOT_IN_FUTURE_MESSAGE = "La primera convocatoria debe tener una fecha futura"
ANOTHER_CURRENT_MEETING_MESSAGE = "Ya hay otra junta vigente publicada"
MEETING_NOT_CURRENT_MESSAGE = "Solo se puede despublicar la junta vigente"
MEETING_HAS_REPRESENTATION_FORMS_MESSAGE = "No se puede despublicar una junta que ya ha recibido boletines"
HISTORIC_MEETING_NOT_EDITABLE_MESSAGE = "No se puede editar una junta histórica"
CURRENT_MEETING_TYPE_NOT_EDITABLE_MESSAGE = "No se puede cambiar el tipo de una junta vigente"
MEETING_EDITABLE_FIELDS = frozenset({"type", "title", "announcement", "legal_terms"})
MEETING_NOT_DELETABLE_MESSAGE = "Solo se pueden borrar juntas en borrador"


def get_page_text(db: Session, page_key: PageKey, fallback: str = EMPTY_TEXT) -> str:
    page_content = page_content_repository.find_by_page_key(db, page_key)
    return page_content.body if page_content else fallback


def get_no_active_meeting_text(db: Session) -> PageContent:
    page_content = page_content_repository.find_by_page_key(db, PageKey.NO_ACTIVE_MEETING)
    return page_content or PageContent(title=NO_ACTIVE_MEETING_MESSAGE, body=EMPTY_TEXT)


def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, start_of_madrid_day(datetime.now(UTC)))
    if meeting is None:
        raise NotFoundError(get_page_text(db, PageKey.NO_ACTIVE_MEETING, NO_ACTIVE_MEETING_MESSAGE))
    return meeting


def create_meeting(db: Session, meeting_data: MeetingCreate, current_user: AppUser) -> Meeting:
    meeting = Meeting(
        created_by=current_user.id,
        type=meeting_data.type,
        title=meeting_data.title,
        announcement=meeting_data.announcement or get_page_text(db, PageKey.DEFAULT_ANNOUNCEMENT),
        legal_terms=meeting_data.legal_terms or get_page_text(db, PageKey.DEFAULT_LEGAL_TERMS),
        status=MeetingStatus.DRAFT,
        calls=build_calls(meeting_data),
    )
    meeting = meeting_repository.add(db, meeting)
    add_representation_template(db, meeting, current_user)
    return meeting


def add_representation_template(db: Session, meeting: Meeting, uploader: AppUser) -> None:
    template_path = Path(settings.REPRESENTATION_TEMPLATE_PATH)
    if not template_path.is_file():
        logger.warning("Representation template not found at %s", template_path)
        return
    try:
        file_path = file_storage_service.copy_pdf(template_path, file_storage_service.build_meeting_folder(meeting.id))
    except (OSError, InvalidDataError, PayloadTooLargeError):
        logger.exception("Representation template could not be copied for meeting %s", meeting.id)
        return
    document = Document(
        meeting_id=meeting.id,
        uploaded_by=uploader.id,
        title=REPRESENTATION_TEMPLATE_TITLE,
        file_path=file_path,
    )
    try:
        document_repository.add(db, document)
    except SQLAlchemyError:
        db.rollback()
        file_storage_service.delete_file(file_path)
        logger.exception("Representation template could not be saved for meeting %s", meeting.id)
        return
    db.refresh(meeting)


def get_default_texts(db: Session) -> MeetingDefaultTextsRead:
    return MeetingDefaultTextsRead(
        announcement=get_page_text(db, PageKey.DEFAULT_ANNOUNCEMENT),
        legal_terms=get_page_text(db, PageKey.DEFAULT_LEGAL_TERMS),
    )


def get_existing_meeting(db: Session, meeting_id: int) -> Meeting:
    meeting = meeting_repository.find_by_id(db, meeting_id)
    if meeting is None:
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)
    return meeting


def change_meeting_status(db: Session, meeting_id: int, status_data: MeetingStatusUpdate) -> MeetingStatusRead:
    meeting = get_existing_meeting(db, meeting_id)
    if meeting.status == status_data.status:
        raise ConflictError(MEETING_ALREADY_IN_STATUS_MESSAGES[status_data.status])
    now = datetime.now(UTC)
    if status_data.status == MeetingStatus.PUBLISHED:
        publish_meeting(db, meeting, now)
    else:
        unpublish_meeting(db, meeting, now)
    meeting = meeting_repository.save(db, meeting)
    notice_delivery = send_meeting_notice(db, status_data.notice) if status_data.notice else None
    return MeetingStatusRead.model_validate(meeting).model_copy(update={"notice_delivery": notice_delivery})


def send_meeting_notice(db: Session, notice: MeetingNoticeCreate) -> NoticeDeliveryRead:
    recipients = app_user_repository.list_active_shareholder_emails(db)
    failed_recipients = email_service.send_bulk_email(recipients, notice.subject, notice.body)
    return NoticeDeliveryRead(recipient_count=len(recipients), failed_recipients=failed_recipients)


def count_notice_recipients(db: Session) -> NoticeRecipientsRead:
    return NoticeRecipientsRead(count=len(app_user_repository.list_active_shareholder_emails(db)))


def publish_meeting(db: Session, meeting: Meeting, now: datetime) -> None:
    ensure_meeting_is_publishable(meeting, now)
    ensure_no_current_meeting(db, now)
    meeting.status = MeetingStatus.PUBLISHED
    meeting.published_at = now


def unpublish_meeting(db: Session, meeting: Meeting, now: datetime) -> None:
    ensure_meeting_is_current(db, meeting, now)
    ensure_meeting_has_no_representation_forms(db, meeting)
    meeting.status = MeetingStatus.DRAFT
    meeting.published_at = None


def ensure_meeting_is_publishable(meeting: Meeting, now: datetime) -> None:
    if not meeting.announcement.strip():
        raise InvalidDataError(EMPTY_ANNOUNCEMENT_MESSAGE)
    if not meeting.legal_terms.strip():
        raise InvalidDataError(EMPTY_LEGAL_TERMS_MESSAGE)
    first_call = next((call for call in meeting.calls if call.call_number == FIRST_CALL_NUMBER), None)
    if first_call is None or as_utc(first_call.starts_at) <= now:
        raise InvalidDataError(FIRST_CALL_NOT_IN_FUTURE_MESSAGE)


def ensure_no_current_meeting(db: Session, now: datetime) -> None:
    if meeting_repository.find_current(db, start_of_madrid_day(now)) is not None:
        raise ConflictError(ANOTHER_CURRENT_MEETING_MESSAGE)


def ensure_meeting_is_current(db: Session, meeting: Meeting, now: datetime) -> None:
    current_meeting = meeting_repository.find_current(db, start_of_madrid_day(now))
    if current_meeting is None or current_meeting.id != meeting.id:
        raise InvalidDataError(MEETING_NOT_CURRENT_MESSAGE)


def ensure_meeting_has_no_representation_forms(db: Session, meeting: Meeting) -> None:
    if meeting_repository.has_representation_forms(db, meeting.id):
        raise ConflictError(MEETING_HAS_REPRESENTATION_FORMS_MESSAGE)


def update_meeting(db: Session, meeting_id: int, meeting_data: MeetingUpdate) -> Meeting:
    meeting = get_existing_meeting(db, meeting_id)
    ensure_meeting_is_editable(meeting, meeting_data, datetime.now(UTC))
    apply_meeting_fields(meeting, meeting_data)
    apply_meeting_calls(meeting, meeting_data)
    ensure_calls_in_order(meeting)
    return meeting_repository.save(db, meeting)


def ensure_meeting_is_editable(meeting: Meeting, meeting_data: MeetingUpdate, now: datetime) -> None:
    meeting_phase = get_meeting_phase(meeting, now)
    if meeting_phase == MeetingPhase.HISTORIC:
        raise ConflictError(HISTORIC_MEETING_NOT_EDITABLE_MESSAGE)
    is_type_changed = "type" in meeting_data.model_fields_set and meeting_data.type != meeting.type
    if meeting_phase == MeetingPhase.CURRENT and is_type_changed:
        raise ConflictError(CURRENT_MEETING_TYPE_NOT_EDITABLE_MESSAGE)


def apply_meeting_fields(meeting: Meeting, meeting_data: MeetingUpdate) -> None:
    for field_name, value in meeting_data.model_dump(include=MEETING_EDITABLE_FIELDS, exclude_unset=True).items():
        setattr(meeting, field_name, value)


def apply_meeting_calls(meeting: Meeting, meeting_data: MeetingUpdate) -> None:
    if meeting_data.first_call is not None:
        set_call(meeting, FIRST_CALL_NUMBER, meeting_data.first_call)
    if "second_call" not in meeting_data.model_fields_set:
        return
    if meeting_data.second_call is None:
        remove_call(meeting, SECOND_CALL_NUMBER)
    else:
        set_call(meeting, SECOND_CALL_NUMBER, meeting_data.second_call)


def set_call(meeting: Meeting, call_number: int, call_data: MeetingCallCreate) -> None:
    existing_call = find_call(meeting, call_number)
    if existing_call is None:
        meeting.calls.append(build_call(call_number, call_data))
        return
    for field_name, value in call_data.model_dump().items():
        setattr(existing_call, field_name, value)


def remove_call(meeting: Meeting, call_number: int) -> None:
    existing_call = find_call(meeting, call_number)
    if existing_call is not None:
        meeting.calls.remove(existing_call)


def find_call(meeting: Meeting, call_number: int) -> MeetingCall | None:
    return next((call for call in meeting.calls if call.call_number == call_number), None)


def ensure_calls_in_order(meeting: Meeting) -> None:
    first_call = find_call(meeting, FIRST_CALL_NUMBER)
    second_call = find_call(meeting, SECOND_CALL_NUMBER)
    if first_call and second_call and as_utc(second_call.starts_at) <= as_utc(first_call.starts_at):
        raise InvalidDataError(SECOND_CALL_NOT_AFTER_FIRST_MESSAGE)


def delete_meeting(db: Session, meeting_id: int) -> None:
    meeting = get_existing_meeting(db, meeting_id)
    ensure_meeting_is_draft(meeting)
    document_paths = [document.file_path for document in meeting.documents]
    meeting_repository.delete(db, meeting)
    for document_path in document_paths:
        delete_document_file(document_path)
    for folder_path in get_document_folders(document_paths):
        delete_document_folder(folder_path)


def delete_document_file(document_path: str) -> None:
    try:
        file_storage_service.delete_file(document_path)
    except OSError as error:
        logger.warning("Document file could not be deleted: %s", error)


def get_document_folders(document_paths: list[str]) -> set[str]:
    return {PurePosixPath(document_path).parent.as_posix() for document_path in document_paths}


def delete_document_folder(folder_path: str) -> None:
    try:
        file_storage_service.delete_folder_if_empty(folder_path)
    except OSError as error:
        logger.warning("Document folder could not be deleted: %s", error)


def ensure_meeting_is_draft(meeting: Meeting) -> None:
    if meeting.status != MeetingStatus.DRAFT:
        raise ConflictError(MEETING_NOT_DELETABLE_MESSAGE)


def build_calls(meeting_data: MeetingCreate) -> list[MeetingCall]:
    calls = [build_call(FIRST_CALL_NUMBER, meeting_data.first_call)]
    if meeting_data.second_call is not None:
        calls.append(build_call(SECOND_CALL_NUMBER, meeting_data.second_call))
    return calls


def build_call(call_number: int, call_data: MeetingCallCreate) -> MeetingCall:
    return MeetingCall(call_number=call_number, **call_data.model_dump())


def as_utc(moment: datetime) -> datetime:
    return moment if moment.tzinfo is not None else moment.replace(tzinfo=UTC)


def get_last_call_at(meeting: Meeting) -> datetime | None:
    return max((as_utc(call.starts_at) for call in meeting.calls), default=None)


def start_of_madrid_day(moment: datetime) -> datetime:
    madrid_date = moment.astimezone(MADRID_TIME_ZONE).date()
    return datetime.combine(madrid_date, time.min, tzinfo=MADRID_TIME_ZONE).astimezone(UTC)


def get_meeting_phase(meeting: Meeting, now: datetime) -> MeetingPhase:
    last_call_at = get_last_call_at(meeting)
    if meeting.status != MeetingStatus.PUBLISHED or last_call_at is None:
        return MeetingPhase.DRAFT
    if last_call_at < start_of_madrid_day(now):
        return MeetingPhase.HISTORIC
    return MeetingPhase.CURRENT


def list_meetings(db: Session, current_user: AppUser, phase: MeetingPhase | None) -> list[MeetingSummaryRead]:
    phases = get_visible_phases(current_user, phase)
    if not phases:
        return []
    now = datetime.now(UTC)
    meetings = meeting_repository.find_by_phases(db, phases, start_of_madrid_day(now))
    return [build_meeting_summary(meeting, now) for meeting in meetings]


def get_visible_phases(user: AppUser, phase: MeetingPhase | None) -> list[MeetingPhase]:
    requested_phases = [phase] if phase is not None else list(MeetingPhase)
    return [requested_phase for requested_phase in requested_phases if not is_hidden_from(user, requested_phase)]


def build_meeting_summary(meeting: Meeting, now: datetime) -> MeetingSummaryRead:
    return MeetingSummaryRead(
        id=meeting.id,
        type=meeting.type,
        title=meeting.title,
        phase=get_meeting_phase(meeting, now),
        published_at=meeting.published_at,
        last_call_at=get_last_call_at(meeting),
        documents=sort_by_upload(meeting.documents),
    )


def sort_by_upload(documents: list[Document]) -> list[Document]:
    return sorted(documents, key=lambda document: (document.uploaded_at, document.id))


def get_meeting(db: Session, current_user: AppUser, meeting_id: int) -> MeetingDetailRead:
    meeting = meeting_repository.find_by_id(db, meeting_id)
    meeting_phase = get_meeting_phase(meeting, datetime.now(UTC)) if meeting is not None else None
    if meeting is None or is_hidden_from(current_user, meeting_phase):
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)
    return MeetingDetailRead.model_validate(
        {
            "id": meeting.id,
            "type": meeting.type,
            "title": meeting.title,
            "phase": meeting_phase,
            "published_at": meeting.published_at,
            "last_call_at": get_last_call_at(meeting),
            "announcement": meeting.announcement,
            "legal_terms": meeting.legal_terms,
            "calls": meeting.calls,
            "documents": sort_by_upload(meeting.documents),
        },
        from_attributes=True,
    )


def is_hidden_from(user: AppUser, meeting_phase: MeetingPhase) -> bool:
    return meeting_phase == MeetingPhase.DRAFT and user.role not in DRAFT_VIEWER_ROLES
