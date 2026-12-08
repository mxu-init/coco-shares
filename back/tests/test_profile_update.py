from collections.abc import Callable
from decimal import Decimal

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import PersonType, UserRole
from app.core.security import create_access_token
from app.models import AppUser, Shareholder

scenarios("profile_update.feature")

CURRENT_USER_PATH = f"{settings.API_V1_PREFIX}/auth/me"
VALID_DNI = "11111111H"


@given("a logged in user", target_fixture="user")
def save_logged_in_user(create_user: Callable[..., AppUser], db_session: Session) -> AppUser:
    user = create_user(UserRole.USER)
    user.tax_id = VALID_DNI
    db_session.commit()
    return user


@given("the user has a shareholder record")
def add_shareholder(db_session: Session, user: AppUser) -> None:
    user.phone = "600111222"
    user.address = "Calle Mayor 1, Murcia"
    user.shareholder = Shareholder(
        shares_count=100,
        shares_percentage=Decimal("1.5"),
        share_capital=Decimal("100"),
        representative_name="Carmen Ortiz Ruiz",
    )
    db_session.commit()


@given("the user is a company")
def make_user_company(db_session: Session, user: AppUser) -> None:
    user.person_type = PersonType.LEGAL_ENTITY
    user.last_name = None
    user.tax_id = "B12345674"
    db_session.commit()


@pytest.fixture
def headers(user: AppUser) -> dict[str, str]:
    token = create_access_token(subject=str(user.id), role=user.role)
    return {"Authorization": f"Bearer {token}"}


@given(parsers.parse('another user with tax id "{tax_id}" exists'))
def save_user_with_tax_id(create_user: Callable[..., AppUser], db_session: Session, tax_id: str) -> None:
    user = create_user(UserRole.USER)
    user.tax_id = tax_id
    db_session.commit()


@when(parsers.parse('the user changes their "{field}" to "{value}"'), target_fixture="response")
def change_profile_field(client, headers: dict[str, str], field: str, value: str):
    return client.patch(CURRENT_USER_PATH, json={field: value}, headers=headers)


@when(parsers.parse('the user becomes a company with tax id "{tax_id}"'), target_fixture="response")
def change_to_company(client, headers: dict[str, str], tax_id: str):
    profile_changes = {"person_type": PersonType.LEGAL_ENTITY, "tax_id": tax_id}
    return client.patch(CURRENT_USER_PATH, json=profile_changes, headers=headers)


@when("the user removes their representative", target_fixture="response")
def remove_representative(client, headers: dict[str, str]):
    return client.patch(CURRENT_USER_PATH, json={"shareholder": {"representative_name": ""}}, headers=headers)


@when(parsers.parse('the user changes their representative tax id to "{tax_id}"'), target_fixture="response")
def change_representative_tax_id(client, headers: dict[str, str], tax_id: str):
    return client.patch(CURRENT_USER_PATH, json={"shareholder": {"representative_tax_id": tax_id}}, headers=headers)


@then(parsers.parse('the profile representative tax id is "{tax_id}"'))
def check_profile_representative_tax_id(response, tax_id: str) -> None:
    assert response.json()["shareholder"]["representative_tax_id"] == tax_id


@then(parsers.parse('the profile "{field}" is "{value}"'))
def check_profile_field(response, field: str, value: str) -> None:
    assert response.json()[field] == value


@then("the profile has no last name")
def check_profile_without_last_name(response) -> None:
    body = response.json()
    assert body["person_type"] == PersonType.LEGAL_ENTITY
    assert body["last_name"] is None
