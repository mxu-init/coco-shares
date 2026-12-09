from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.models.meeting_model import Meeting
from app.models.page_content_model import PageContent
from app.schemas.meeting_schema import PublicMeetingRead
from app.schemas.page_content_schema import PageTextRead
from app.services import meeting_service

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/meeting", response_model=PublicMeetingRead)
def read_public_meeting(db: Session = Depends(get_db)) -> Meeting:
    return meeting_service.get_current_meeting(db)


@router.get("/no-active-meeting", response_model=PageTextRead)
def read_no_active_meeting_text(db: Session = Depends(get_db)) -> PageContent:
    return meeting_service.get_no_active_meeting_text(db)
