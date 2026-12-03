from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.core.enums import RepresentationFormStatus


class RepresentationFormRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    status: RepresentationFormStatus
    sent_at: datetime


class MyRepresentationFormRead(BaseModel):
    meeting_id: int
    status: RepresentationFormStatus | None
    sent_at: datetime | None
    deadline: datetime
    can_submit: bool


class ReceivedRepresentationFormRead(BaseModel):
    id: int
    shareholder_id: int
    shareholder_name: str
    sent_to: str
    sent_at: datetime
    status: RepresentationFormStatus
