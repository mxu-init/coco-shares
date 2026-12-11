from datetime import UTC, datetime
from typing import Self

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.enums import MeetingPhase, MeetingStatus, MeetingType
from app.models.meeting_call_model import LOCATION_MAX_LENGTH, ONLINE_URL_MAX_LENGTH
from app.models.meeting_model import TITLE_MAX_LENGTH

HTTPS_URL_PATTERN = r"^https://\S+$"
SECOND_CALL_NOT_AFTER_FIRST_MESSAGE = "La segunda convocatoria debe ser posterior a la primera"
NOTICE_SUBJECT_MAX_LENGTH = 255
NOTICE_ONLY_WHEN_PUBLISHING_MESSAGE = "El correo de convocatoria solo se envía al publicar la junta"
NON_NULLABLE_UPDATE_FIELDS = frozenset({"type", "title", "announcement", "legal_terms", "first_call"})


class MeetingCallCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    starts_at: AwareDatetime
    location: str | None = Field(None, min_length=1, max_length=LOCATION_MAX_LENGTH)
    online_url: str | None = Field(None, max_length=ONLINE_URL_MAX_LENGTH, pattern=HTTPS_URL_PATTERN)

    @field_validator("starts_at")
    @classmethod
    def convert_to_utc(cls, starts_at: datetime) -> datetime:
        return starts_at.astimezone(UTC)

    @field_validator("starts_at")
    @classmethod
    def require_future_date(cls, starts_at: datetime) -> datetime:
        if starts_at <= datetime.now(UTC):
            raise ValueError("La convocatoria debe ser posterior a la fecha actual")
        return starts_at

    @model_validator(mode="after")
    def require_location_or_online_url(self) -> Self:
        if self.location is None and self.online_url is None:
            raise ValueError("La convocatoria necesita un lugar o un enlace online")
        return self


class MeetingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    type: MeetingType
    title: str = Field(min_length=1, max_length=TITLE_MAX_LENGTH)
    announcement: str | None = Field(None, min_length=1)
    legal_terms: str | None = Field(None, min_length=1)
    first_call: MeetingCallCreate
    second_call: MeetingCallCreate | None = None

    @model_validator(mode="after")
    def require_second_call_after_first(self) -> Self:
        if self.second_call is not None and self.second_call.starts_at <= self.first_call.starts_at:
            raise ValueError(SECOND_CALL_NOT_AFTER_FIRST_MESSAGE)
        return self


class MeetingUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    type: MeetingType | None = None
    title: str | None = Field(None, min_length=1, max_length=TITLE_MAX_LENGTH)
    announcement: str | None = Field(None, min_length=1)
    legal_terms: str | None = Field(None, min_length=1)
    first_call: MeetingCallCreate | None = None
    second_call: MeetingCallCreate | None = None

    @model_validator(mode="after")
    def forbid_null_required_fields(self) -> Self:
        sent_fields = self.model_fields_set & NON_NULLABLE_UPDATE_FIELDS
        if any(getattr(self, field_name) is None for field_name in sent_fields):
            raise ValueError("Los campos obligatorios de la junta no pueden estar vacíos")
        return self

    @model_validator(mode="after")
    def require_second_call_after_first(self) -> Self:
        if self.first_call and self.second_call and self.second_call.starts_at <= self.first_call.starts_at:
            raise ValueError(SECOND_CALL_NOT_AFTER_FIRST_MESSAGE)
        return self


class MeetingNoticeCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    subject: str = Field(min_length=1, max_length=NOTICE_SUBJECT_MAX_LENGTH)
    body: str = Field(min_length=1)


class MeetingStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: MeetingStatus
    notice: MeetingNoticeCreate | None = None

    @model_validator(mode="after")
    def check_notice_only_when_publishing(self) -> Self:
        if self.notice is not None and self.status != MeetingStatus.PUBLISHED:
            raise ValueError(NOTICE_ONLY_WHEN_PUBLISHING_MESSAGE)
        return self


class MeetingCallRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    call_number: int
    starts_at: datetime
    location: str | None
    online_url: str | None


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    uploaded_at: datetime


class MeetingBaseRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: MeetingType
    title: str
    announcement: str
    legal_terms: str
    published_at: datetime | None
    calls: list[MeetingCallRead]


class CurrentMeetingRead(MeetingBaseRead):
    documents: list[DocumentRead]


class MeetingRead(MeetingBaseRead):
    status: MeetingStatus
    created_at: datetime
    updated_at: datetime
    documents: list[DocumentRead]


class NoticeDeliveryRead(BaseModel):
    recipient_count: int
    failed_recipients: list[str]


class MeetingStatusRead(MeetingRead):
    notice_delivery: NoticeDeliveryRead | None = None


class NoticeRecipientsRead(BaseModel):
    count: int


class PublicMeetingCallRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    call_number: int
    starts_at: datetime
    location: str | None


class PublicMeetingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    type: MeetingType
    title: str
    published_at: datetime | None
    announcement: str
    calls: list[PublicMeetingCallRead]


class MeetingDefaultTextsRead(BaseModel):
    announcement: str
    legal_terms: str


class MeetingSummaryRead(BaseModel):
    id: int
    type: MeetingType
    title: str
    phase: MeetingPhase
    published_at: datetime | None
    last_call_at: datetime | None
    documents: list[DocumentRead]


class MeetingDetailRead(MeetingBaseRead):
    phase: MeetingPhase
    last_call_at: datetime | None
    documents: list[DocumentRead]
