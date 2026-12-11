from datetime import date
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.board_member_model import DIRECTOR_TYPE_MAX_LENGTH, FULL_NAME_MAX_LENGTH, POSITION_MAX_LENGTH

REELECTION_BEFORE_APPOINTMENT_MESSAGE = "La última reelección no puede ser anterior al primer nombramiento"


class BoardMemberCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: str = Field(min_length=1, max_length=FULL_NAME_MAX_LENGTH)
    position: str = Field(min_length=1, max_length=POSITION_MAX_LENGTH)
    director_type: str | None = Field(None, min_length=1, max_length=DIRECTOR_TYPE_MAX_LENGTH)
    first_appointed_at: date
    last_reelected_at: date | None = None

    @model_validator(mode="after")
    def require_reelection_after_appointment(self) -> Self:
        if self.last_reelected_at is not None and self.last_reelected_at < self.first_appointed_at:
            raise ValueError(REELECTION_BEFORE_APPOINTMENT_MESSAGE)
        return self


class BoardMemberUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = None
    position: str | None = None
    director_type: str | None = None
    first_appointed_at: date | None = None
    last_reelected_at: date | None = None


class BoardMemberRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    position: str
    director_type: str | None
    first_appointed_at: date
    last_reelected_at: date | None
