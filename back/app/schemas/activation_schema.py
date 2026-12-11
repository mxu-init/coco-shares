from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.enums import PersonType
from app.core.tax_id_validators import normalize_optional_tax_id
from app.models.app_user_model import ADDRESS_MAX_LENGTH, LAST_NAME_MAX_LENGTH, PHONE_MAX_LENGTH


class ActivationPersonalData(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    last_name: str | None = Field(None, max_length=LAST_NAME_MAX_LENGTH)
    tax_id: str | None = None
    phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    address: str | None = Field(None, max_length=ADDRESS_MAX_LENGTH)

    @field_validator("tax_id")
    @classmethod
    def normalize_tax_id_value(cls, tax_id: str | None) -> str | None:
        return normalize_optional_tax_id(tax_id)


class ActivationRequest(ActivationPersonalData):
    token: str
    new_password: str


class ActivationTokenRequest(BaseModel):
    token: str


class ActivationDetailsRead(BaseModel):
    first_name: str
    person_type: PersonType
    needs_personal_data: bool
    has_shareholder: bool
    last_name: str | None
    tax_id: str | None
    phone: str | None
    address: str | None
