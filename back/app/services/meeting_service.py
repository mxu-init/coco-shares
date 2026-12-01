from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, PageKey
from app.core.exceptions import ConflictError, InvalidDataError, NotFoundError
from app.models.app_user_model import AppUser
from app.models.meeting_call_model import FIRST_CALL_NUMBER, SECOND_CALL_NUMBER, MeetingCall
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository
from app.schemas.meeting_schema import MeetingCallCreate, MeetingCreate, MeetingDefaultTextsRead, MeetingStatusUpdate

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"
EMPTY_TEXT = ""
MEETING_NOT_FOUND_MESSAGE = "Junta no encontrada"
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


def get_page_text(db: Session, page_key: PageKey, fallback: str = EMPTY_TEXT) -> str:
    page_content = page_content_repository.find_by_page_key(db, page_key)
    return page_content.body if page_content else fallback


def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, datetime.now(UTC))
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
    return meeting_repository.add(db, meeting)


def get_default_texts(db: Session) -> MeetingDefaultTextsRead:
    return MeetingDefaultTextsRead(
        announcement=get_page_text(db, PageKey.DEFAULT_ANNOUNCEMENT),
        legal_terms=get_page_text(db, PageKey.DEFAULT_LEGAL_TERMS),
    )


def get_meeting(db: Session, meeting_id: int) -> Meeting:
    meeting = meeting_repository.find_by_id(db, meeting_id)
    if meeting is None:
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)
    return meeting


def list_meetings(db: Session) -> list[Meeting]:
    return meeting_repository.find_all(db)


def change_meeting_status(db: Session, meeting_id: int, status_data: MeetingStatusUpdate) -> Meeting:
    meeting = get_meeting(db, meeting_id)
    if meeting.status == status_data.status:
        raise ConflictError(MEETING_ALREADY_IN_STATUS_MESSAGES[status_data.status])
    now = datetime.now(UTC)
    if status_data.status == MeetingStatus.PUBLISHED:
        publish_meeting(db, meeting, now)
    else:
        unpublish_meeting(db, meeting, now)
    return meeting_repository.save(db, meeting)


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
    if first_call is None or first_call.starts_at <= now:
        raise InvalidDataError(FIRST_CALL_NOT_IN_FUTURE_MESSAGE)


def ensure_no_current_meeting(db: Session, now: datetime) -> None:
    if meeting_repository.find_current(db, now) is not None:
        raise ConflictError(ANOTHER_CURRENT_MEETING_MESSAGE)


def ensure_meeting_is_current(db: Session, meeting: Meeting, now: datetime) -> None:
    current_meeting = meeting_repository.find_current(db, now)
    if current_meeting is None or current_meeting.id != meeting.id:
        raise InvalidDataError(MEETING_NOT_CURRENT_MESSAGE)


def ensure_meeting_has_no_representation_forms(db: Session, meeting: Meeting) -> None:
    if meeting_repository.has_representation_forms(db, meeting.id):
        raise ConflictError(MEETING_HAS_REPRESENTATION_FORMS_MESSAGE)


def build_calls(meeting_data: MeetingCreate) -> list[MeetingCall]:
    calls = [build_call(FIRST_CALL_NUMBER, meeting_data.first_call)]
    if meeting_data.second_call is not None:
        calls.append(build_call(SECOND_CALL_NUMBER, meeting_data.second_call))
    return calls


def build_call(call_number: int, call_data: MeetingCallCreate) -> MeetingCall:
    return MeetingCall(call_number=call_number, **call_data.model_dump())
