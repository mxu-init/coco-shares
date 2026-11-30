from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.meeting_model import Meeting
from app.schemas.meeting_schema import CurrentMeetingRead
from app.services import meeting_service

router = APIRouter(
    prefix="/meetings",
    tags=["meetings"],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)


@router.get("/current", response_model=CurrentMeetingRead)
def read_current_meeting(db: Session = Depends(get_db)) -> Meeting:
    return meeting_service.get_current_meeting(db)