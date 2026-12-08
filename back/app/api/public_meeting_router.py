from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.models.meeting_model import Meeting
from app.schemas.meeting_schema import PublicMeetingRead
from app.services import meeting_service

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/meeting", response_model=PublicMeetingRead)
def read_public_meeting(db: Session = Depends(get_db)) -> Meeting:
    return meeting_service.get_current_meeting(db)
