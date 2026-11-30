from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.models.meeting_model import Meeting
from app.schemas.meeting_schema import MeetingCreate, MeetingRead
from app.services import meeting_service

router = APIRouter(prefix="/meetings", tags=["meetings"])


@router.post("", response_model=MeetingRead, status_code=status.HTTP_201_CREATED)
def create_meeting(
    meeting_data: MeetingCreate,
    current_user: AppUser = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
    db: Session = Depends(get_db),
) -> Meeting:
    return meeting_service.create_meeting(db, meeting_data, current_user)
