from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.core.enums import MeetingPhase, MeetingType


class MeetingCallRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    call_number: int
    starts_at: datetime
    location: str | None
    online_url: str | None


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    uploaded_at: datetime


class CurrentMeetingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: MeetingType
    title: str
    announcement: str
    legal_terms: str
    published_at: datetime | None
    calls: list[MeetingCallRead]
    documents: list[DocumentRead]


class MeetingSummaryRead(BaseModel):
    id: int
    type: MeetingType
    title: str
    phase: MeetingPhase
    published_at: datetime | None
    last_call_at: datetime | None


class MeetingRead(MeetingSummaryRead):
    announcement: str
    legal_terms: str
    calls: list[MeetingCallRead]
    documents: list[DocumentRead]

