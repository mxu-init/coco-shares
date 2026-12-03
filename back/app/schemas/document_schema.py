from datetime import datetime

from pydantic import BaseModel, ConfigDict


class UploadedDocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    meeting_id: int
    title: str
    uploaded_by: int | None
    uploaded_at: datetime

class DocumentSummaryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    uploaded_at: datetime