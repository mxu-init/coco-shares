from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.tax_id_validators import normalize_optional_tax_id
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


class ShareholderRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    representative_name: str | None
    representative_tax_id: str | None
    shares_count: int
    shares_percentage: Decimal
    share_capital: Decimal


class ShareholderPublicRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    first_name: str
    last_name: str | None
    representative_name: str | None
    shares_count: int
    shares_percentage: Decimal
    share_capital: Decimal


class ShareholderPublicPageRead(BaseModel):
    items: list[ShareholderPublicRead]
    total: int
    page: int
    size: int


class ShareholderUpdate(BaseModel):
    representative_name: str | None = None
    representative_tax_id: str | None = None
    shares_count: int | None = None
    shares_percentage: Decimal | None = None
    share_capital: Decimal | None = None
