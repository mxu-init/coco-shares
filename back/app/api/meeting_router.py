from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, get_db, require_roles
from app.core.enums import MeetingPhase, UserRole
from app.models.app_user_model import AppUser
from app.models.meeting_model import Meeting
from app.schemas.meeting_schema import (
    CurrentMeetingRead,
    MeetingCreate,
    MeetingDefaultTextsRead,
    MeetingDetailRead,
    MeetingRead,
    MeetingStatusRead,
    MeetingStatusUpdate,
    MeetingSummaryRead,
    MeetingUpdate,
    NoticeRecipientsRead,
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
    "/notice-recipients",
    response_model=NoticeRecipientsRead,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def read_notice_recipients(db: Session = Depends(get_db)) -> NoticeRecipientsRead:
    return meeting_service.count_notice_recipients(db)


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


@router.get("", response_model=list[MeetingSummaryRead])
def read_meetings(
    phase: MeetingPhase | None = None,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
) -> list[MeetingSummaryRead]:
    return meeting_service.list_meetings(db, current_user, phase)


@router.get("/{meeting_id}", response_model=MeetingDetailRead)
def read_meeting(
    meeting_id: int,
    db: Session = Depends(get_db),
    current_user: AppUser = Depends(get_current_user),
) -> MeetingDetailRead:
    return meeting_service.get_meeting(db, current_user, meeting_id)


@router.patch(
    "/{meeting_id}",
    response_model=MeetingRead,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def update_meeting(
    meeting_id: int,
    meeting_data: MeetingUpdate,
    db: Session = Depends(get_db),
) -> Meeting:
    return meeting_service.update_meeting(db, meeting_id, meeting_data)


@router.delete(
    "/{meeting_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def delete_meeting(meeting_id: int, db: Session = Depends(get_db)) -> None:
    meeting_service.delete_meeting(db, meeting_id)


@router.patch(
    "/{meeting_id}/status",
    response_model=MeetingStatusRead,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def change_meeting_status(
    meeting_id: int,
    status_data: MeetingStatusUpdate,
    db: Session = Depends(get_db),
) -> MeetingStatusRead:
    return meeting_service.change_meeting_status(db, meeting_id, status_data)
