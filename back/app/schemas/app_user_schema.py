from datetime import datetime
from decimal import Decimal
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.enums import PersonType, UserRole
from app.core.tax_id_validators import normalize_tax_id
from app.models.app_user_model import (
    ADDRESS_MAX_LENGTH,
    EMAIL_MAX_LENGTH,
    FIRST_NAME_MAX_LENGTH,
    LAST_NAME_MAX_LENGTH,
    PHONE_MAX_LENGTH,
)
from app.models.shareholder_model import (
    MAX_SHARES_PERCENTAGE,
    MIN_SHARES_PERCENTAGE,
    REPRESENTATIVE_NAME_MAX_LENGTH,
    REPRESENTATIVE_TAX_ID_MAX_LENGTH,
    SHARE_CAPITAL_PRECISION,
    SHARE_CAPITAL_SCALE,
    SHARES_PERCENTAGE_PRECISION,
    SHARES_PERCENTAGE_SCALE,
)

EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
NON_NULLABLE_PROFILE_FIELDS = ("person_type", "first_name", "tax_id", "shareholder")


def normalize_optional_tax_id(tax_id: str | None) -> str | None:
    if tax_id is None:
        return None
    return normalize_tax_id(tax_id) or None


class ShareholderCreate(BaseModel):
    representative_name: str | None = Field(None, max_length=REPRESENTATIVE_NAME_MAX_LENGTH)
    representative_tax_id: str | None = Field(None, max_length=REPRESENTATIVE_TAX_ID_MAX_LENGTH)
    shares_count: int = Field(ge=0)
    shares_percentage: Decimal = Field(
        ge=MIN_SHARES_PERCENTAGE,
        le=MAX_SHARES_PERCENTAGE,
        max_digits=SHARES_PERCENTAGE_PRECISION,
        decimal_places=SHARES_PERCENTAGE_SCALE,
    )
    share_capital: Decimal = Field(ge=0, max_digits=SHARE_CAPITAL_PRECISION, decimal_places=SHARE_CAPITAL_SCALE)

    @field_validator("representative_tax_id")
    @classmethod
    def normalize_representative_tax_id(cls, tax_id: str | None) -> str | None:
        return normalize_optional_tax_id(tax_id)


class UserPersonalData(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    person_type: PersonType
    first_name: str = Field(min_length=1, max_length=FIRST_NAME_MAX_LENGTH)
    last_name: str | None = Field(None, max_length=LAST_NAME_MAX_LENGTH)
    tax_id: str
    phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    address: str | None = Field(None, max_length=ADDRESS_MAX_LENGTH)

    @field_validator("tax_id")
    @classmethod
    def normalize_tax_id_value(cls, tax_id: str) -> str:
        return normalize_tax_id(tax_id)


class UserCreate(UserPersonalData):
    role: UserRole
    email: str = Field(max_length=EMAIL_MAX_LENGTH, pattern=EMAIL_PATTERN)
    shareholder: ShareholderCreate | None = None

    @field_validator("email")
    @classmethod
    def lowercase_email(cls, email: str) -> str:
        return email.lower()


class RepresentativeUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    representative_name: str | None = Field(None, max_length=REPRESENTATIVE_NAME_MAX_LENGTH)
    representative_tax_id: str | None = Field(None, max_length=REPRESENTATIVE_TAX_ID_MAX_LENGTH)

    @field_validator("representative_tax_id")
    @classmethod
    def normalize_representative_tax_id(cls, tax_id: str | None) -> str | None:
        return normalize_optional_tax_id(tax_id)


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    person_type: PersonType | None = None
    first_name: str | None = Field(None, min_length=1, max_length=FIRST_NAME_MAX_LENGTH)
    last_name: str | None = Field(None, max_length=LAST_NAME_MAX_LENGTH)
    tax_id: str | None = None
    phone: str | None = Field(None, max_length=PHONE_MAX_LENGTH)
    address: str | None = Field(None, max_length=ADDRESS_MAX_LENGTH)
    shareholder: RepresentativeUpdate | None = None

    @model_validator(mode="after")
    def reject_null_required_fields(self) -> Self:
        null_fields = [
            field for field in NON_NULLABLE_PROFILE_FIELDS
            if field in self.model_fields_set and getattr(self, field) is None
        ]
        if null_fields:
            raise ValueError(f"Fields cannot be null: {', '.join(null_fields)}")
        return self


class UserUpdate(BaseModel):
    role: UserRole | None = None
    person_type: PersonType | None = None
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    tax_id: str | None = None
    phone: str | None = None
    address: str | None = None


class UserStatusUpdate(BaseModel):
    is_active: bool


class ShareholderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    representative_name: str | None
    representative_tax_id: str | None
    shares_count: int
    shares_percentage: Decimal
    share_capital: Decimal


class UserListRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: UserRole
    person_type: PersonType
    first_name: str
    last_name: str | None
    tax_id: str
    email: str
    phone: str | None
    is_active: bool
    created_at: datetime


class UserDetailRead(UserListRead):
    address: str | None
    updated_at: datetime
    shareholder: ShareholderRead | None = None


class UserCreatedRead(UserDetailRead):
    activation_token: str


class PasswordResetRead(BaseModel):
    activation_token: str


class UserPageRead(BaseModel):
    items: list[UserListRead]
    total: int
    page: int
    size: int
