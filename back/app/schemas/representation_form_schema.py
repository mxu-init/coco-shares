from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.core.enums import RepresentationFormStatus


class RepresentationFormRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    status: RepresentationFormStatus
    sent_at: datetime
