from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.core.enums import MeetingStatus, PageKey
from app.core.exceptions import NotFoundError
from app.models.app_user_model import AppUser
from app.models.meeting_call_model import FIRST_CALL_NUMBER, SECOND_CALL_NUMBER, MeetingCall
from app.models.meeting_model import Meeting
from app.repositories import meeting_repository, page_content_repository
from app.schemas.meeting_schema import MeetingCallCreate, MeetingCreate, MeetingDefaultTextsRead

NO_ACTIVE_MEETING_MESSAGE = "No hay ninguna junta convocada"
EMPTY_TEXT = ""


def get_current_meeting(db: Session) -> Meeting:
    meeting = meeting_repository.find_current(db, datetime.now(UTC))
    if meeting is not None:
        return meeting
    no_active_meeting_content = page_content_repository.find_by_page_key(db, PageKey.NO_ACTIVE_MEETING)
    message = no_active_meeting_content.body if no_active_meeting_content else NO_ACTIVE_MEETING_MESSAGE
    raise NotFoundError(message)


def create_meeting(db: Session, meeting_data: MeetingCreate, current_user: AppUser) -> Meeting:
    meeting = Meeting(
        created_by=current_user.id,
        type=meeting_data.type,
        title=meeting_data.title,
        announcement=meeting_data.announcement or get_default_text(db, PageKey.DEFAULT_ANNOUNCEMENT),
        legal_terms=meeting_data.legal_terms or get_default_text(db, PageKey.DEFAULT_LEGAL_TERMS),
        status=MeetingStatus.DRAFT,
        calls=build_calls(meeting_data),
    )
    return meeting_repository.add(db, meeting)


def get_default_texts(db: Session) -> MeetingDefaultTextsRead:
    return MeetingDefaultTextsRead(
        announcement=get_default_text(db, PageKey.DEFAULT_ANNOUNCEMENT),
        legal_terms=get_default_text(db, PageKey.DEFAULT_LEGAL_TERMS),
    )


def get_default_text(db: Session, page_key: PageKey) -> str:
    page_content = page_content_repository.find_by_page_key(db, page_key)
    return page_content.body if page_content else EMPTY_TEXT


def build_calls(meeting_data: MeetingCreate) -> list[MeetingCall]:
    calls = [build_call(FIRST_CALL_NUMBER, meeting_data.first_call)]
    if meeting_data.second_call is not None:
        calls.append(build_call(SECOND_CALL_NUMBER, meeting_data.second_call))
    return calls


def build_call(call_number: int, call_data: MeetingCallCreate) -> MeetingCall:
    return MeetingCall(call_number=call_number, **call_data.model_dump())
