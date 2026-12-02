from datetime import UTC, datetime, time
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.enums import MeetingPhase, MeetingStatus, PageKey, UserRole
from app.core.exceptions import NotFoundError
from app.models.app_user_model import AppUser
from app.models.meeting_call_model import FIRST_CALL_NUMBER, SECOND_CALL_NUMBER, MeetingCall
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository
from app.schemas.meeting_schema import (
    MeetingCallCreate,
    MeetingCreate,
    MeetingDefaultTextsRead,
    MeetingDetailRead,
    MeetingSummaryRead,
)

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"
MEETING_NOT_FOUND_MESSAGE = "Junta no encontrada"
MADRID_TIME_ZONE = ZoneInfo("Europe/Madrid")
DRAFT_VIEWER_ROLES = (UserRole.ADMIN, UserRole.MANAGER)
EMPTY_TEXT = ""


def get_page_text(db: Session, page_key: PageKey, fallback: str = EMPTY_TEXT) -> str:
    page_content = page_content_repository.find_by_page_key(db, page_key)
    return page_content.body if page_content else fallback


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
    return meeting_repository.add(db, meeting)


def get_default_texts(db: Session) -> MeetingDefaultTextsRead:
    return MeetingDefaultTextsRead(
        announcement=get_page_text(db, PageKey.DEFAULT_ANNOUNCEMENT),
        legal_terms=get_page_text(db, PageKey.DEFAULT_LEGAL_TERMS),
    )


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
    )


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
            "documents": sorted(meeting.documents, key=lambda document: (document.uploaded_at, document.id)),
        },
        from_attributes=True,
    )


def is_hidden_from(user: AppUser, meeting_phase: MeetingPhase) -> bool:
    return meeting_phase == MeetingPhase.DRAFT and user.role not in DRAFT_VIEWER_ROLES

