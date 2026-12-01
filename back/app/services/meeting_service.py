from datetime import UTC, datetime, time
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.enums import MeetingPhase, MeetingStatus, PageKey
from app.core.exceptions import NotFoundError
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"
MADRID_TIME_ZONE = ZoneInfo("Europe/Madrid")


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

