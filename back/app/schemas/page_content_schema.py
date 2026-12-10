from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.page_content_model import TITLE_MAX_LENGTH

EMPTY_PAGE_TEXT_MESSAGE = "El título y el texto no pueden estar vacíos"


class PageTextRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    body: str


class PageContentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    page_key: str
    title: str
    body: str
    updated_at: datetime


class PageContentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str | None = Field(None, min_length=1, max_length=TITLE_MAX_LENGTH)
    body: str | None = Field(None, min_length=1)

    @model_validator(mode="after")
    def forbid_null_fields(self) -> Self:
        if any(getattr(self, field_name) is None for field_name in self.model_fields_set):
            raise ValueError(EMPTY_PAGE_TEXT_MESSAGE)
        return self
