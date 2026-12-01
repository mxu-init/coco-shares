from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db, require_roles
from app.core.enums import MeetingPhase, UserRole
from app.models.app_user_model import AppUser
from app.models.meeting_model import Meeting
from app.schemas.meeting_schema import CurrentMeetingRead, MeetingRead, MeetingSummaryRead
from app.services import meeting_service

router = APIRouter(
    prefix="/meetings",
    tags=["meetings"],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)


@router.get("/current", response_model=CurrentMeetingRead)
def read_current_meeting(db: Session = Depends(get_db)) -> Meeting:
    return meeting_service.get_current_meeting(db)


@router.get("", response_model=list[MeetingSummaryRead])
def read_meetings(
    phase: MeetingPhase | None = None,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
) -> list[MeetingSummaryRead]:
    return meeting_service.list_meetings(db, current_user, phase)


@router.get("/{meeting_id}", response_model=MeetingRead)
def read_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
) -> MeetingRead:
    return meeting_service.get_meeting(db, current_user, meeting_id)

