from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.models.meeting_model import Meeting
from app.schemas.meeting_schema import (
    CurrentMeetingRead,
    MeetingCreate,
    MeetingDefaultTextsRead,
    MeetingRead,
    MeetingStatusUpdate,
)
from app.services import meeting_service

router = APIRouter(
    prefix="/meetings",
    tags=["meetings"],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)


@router.get("/current", response_model=CurrentMeetingRead)
def read_current_meeting(db: Session = Depends(get_db)) -> Meeting:
    return meeting_service.get_current_meeting(db)


@router.get(
    "",
    response_model=list[MeetingRead],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def list_meetings(db: Session = Depends(get_db)) -> list[Meeting]:
    return meeting_service.list_meetings(db)


@router.post("", response_model=MeetingRead, status_code=status.HTTP_201_CREATED)
def create_meeting(
    meeting_data: MeetingCreate,
    current_user: AppUser = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
    db: Session = Depends(get_db),
) -> Meeting:
    return meeting_service.create_meeting(db, meeting_data, current_user)


@router.get(
    "/default-texts",
    response_model=MeetingDefaultTextsRead,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def get_default_texts(db: Session = Depends(get_db)) -> MeetingDefaultTextsRead:
    return meeting_service.get_default_texts(db)


@router.patch(
    "/{meeting_id}/status",
    response_model=MeetingRead,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def change_meeting_status(
    meeting_id: int,
    status_data: MeetingStatusUpdate,
    db: Session = Depends(get_db),
) -> Meeting:
    return meeting_service.change_meeting_status(db, meeting_id, status_data)
