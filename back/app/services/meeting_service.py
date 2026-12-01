from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from sqlalchemy.orm import Session

from app.core.enums import MeetingPhase, MeetingStatus, PageKey
from app.core.exceptions import NotFoundError
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository

MADRID = ZoneInfo("Europe/Madrid")
NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"

def compute_phase(meeting, now: datetime | None = None) -> MeetingPhase:
    """RN-JUN-07: fase calculada con las fechas, sin tareas programadas.
    Pasa a histórica al terminar el día (hora de Madrid) de su última convocatoria."""
    if meeting.status != MeetingStatus.PUBLISHED:
        return MeetingPhase.DRAFT
    if not meeting.calls:
        return MeetingPhase.CURRENT
    now = (now or datetime.now(MADRID)).astimezone(MADRID)
    last_day = max(c.starts_at.astimezone(MADRID) for c in meeting.calls).date()
    return MeetingPhase.HISTORIC if now.date() > last_day else MeetingPhase.CURRENT


def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, datetime.now(UTC))
    if meeting is not None:
        return meeting
    no_active_meeting_content = page_content_repository.find_by_page_key(db, PageKey.NO_ACTIVE_MEETING)
    message = no_active_meeting_content.body if no_active_meeting_content else NO_ACTIVE_MEETING_MESSAGE
    raise NotFoundError(message)