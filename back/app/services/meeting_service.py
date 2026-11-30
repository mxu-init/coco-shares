from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.enums import PageKey
from app.core.exceptions import NotFoundError
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"


def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, datetime.now(UTC))
    if meeting is not None:
        return meeting
    no_active_meeting_content = page_content_repository.find_by_page_key(db, PageKey.NO_ACTIVE_MEETING)
    message = no_active_meeting_content.body if no_active_meeting_content else NO_ACTIVE_MEETING_MESSAGE
    raise NotFoundError(message)