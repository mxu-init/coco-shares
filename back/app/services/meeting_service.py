from datetime import UTC, datetime, time
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.enums import MeetingPhase, MeetingStatus, PageKey, UserRole
from app.core.exceptions import NotFoundError
from app.models.app_user_model import AppUser
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository
from app.schemas.meeting_schema import MeetingRead, MeetingSummaryRead

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"
MEETING_NOT_FOUND_MESSAGE = "Junta no encontrada"
MADRID_TIME_ZONE = ZoneInfo("Europe/Madrid")
DRAFT_VIEWER_ROLES = (UserRole.ADMIN, UserRole.MANAGER)
EARLIEST_MOMENT = datetime.min.replace(tzinfo=UTC)


def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, datetime.now(UTC))
    if meeting is not None:
        return meeting
    no_active_meeting_content = page_content_repository.find_by_page_key(db, PageKey.NO_ACTIVE_MEETING)
    message = no_active_meeting_content.body if no_active_meeting_content else NO_ACTIVE_MEETING_MESSAGE
    raise NotFoundError(message)


def as_utc(moment: datetime) -> datetime:
    return moment if moment.tzinfo is not None else moment.replace(tzinfo=UTC)


def get_last_call_at(meeting: Meeting) -> datetime | None:
    return max((as_utc(call.starts_at) for call in meeting.calls), default=None)


def start_of_madrid_day(moment: datetime) -> datetime:
    madrid_date = moment.astimezone(MADRID_TIME_ZONE).date()
    return datetime.combine(madrid_date, time.min, tzinfo=MADRID_TIME_ZONE).astimezone(UTC)


def get_meeting_phase(meeting: Meeting, now: datetime) -> MeetingPhase:
    """A published meeting becomes historic once the Madrid day of its last call is over (RN-JUN-07)."""
    last_call_at = get_last_call_at(meeting)
    if meeting.status != MeetingStatus.PUBLISHED or last_call_at is None:
        return MeetingPhase.DRAFT
    if last_call_at < start_of_madrid_day(now):
        return MeetingPhase.HISTORIC
    return MeetingPhase.CURRENT


def list_meetings(db: Session, current_user: AppUser, phase: MeetingPhase | None) -> list[MeetingSummaryRead]:
    now = datetime.now(UTC)
    summaries = []
    for meeting in meeting_repository.find_all(db):
        meeting_phase = get_meeting_phase(meeting, now)
        if is_hidden_from(current_user, meeting_phase) or phase not in (None, meeting_phase):
            continue
        summaries.append(
            MeetingSummaryRead(
                id=meeting.id,
                type=meeting.type,
                title=meeting.title,
                phase=meeting_phase,
                published_at=meeting.published_at,
                last_call_at=get_last_call_at(meeting),
            )
        )
    summaries.sort(key=lambda summary: summary.last_call_at or EARLIEST_MOMENT, reverse=True)
    return summaries


def get_meeting(db: Session, current_user: AppUser, meeting_id: int) -> MeetingRead:
    meeting = meeting_repository.find_by_id(db, meeting_id)
    meeting_phase = get_meeting_phase(meeting, datetime.now(UTC)) if meeting is not None else None
    if meeting is None or is_hidden_from(current_user, meeting_phase):
        raise NotFoundError(MEETING_NOT_FOUND_MESSAGE)
    return MeetingRead.model_validate(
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

