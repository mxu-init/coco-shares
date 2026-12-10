import smtplib

from fastapi.testclient import TestClient
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import PersonType, UserRole
from app.models import AppUser
from app.services.activation_email_service import PASSWORD_RESET_SUBJECT
from tests.fake_mail_server import FakeMailServer

scenarios("user_invitation.feature")

USERS_PATH = f"{settings.API_V1_PREFIX}/users"
ACTIVATION_PATH = f"{settings.API_V1_PREFIX}/auth/activate"
ACTIVATION_DETAILS_PATH = f"{settings.API_V1_PREFIX}/auth/activation-details"
LOGIN_PATH = f"{settings.API_V1_PREFIX}/auth/token"
FRONTEND_URL = "https://portal.example.com"
NEW_PASSWORD = "Segura#2026ok"
SHAREHOLDER_RECORD = {"shares_count": 100, "shares_percentage": "1.0000", "share_capital": "100.00"}
COMPLETION_DATA = {
    "last_name": "López García",
    "phone": "600000000",
    "address": "Calle Mayor 1, Madrid",
    "new_password": NEW_PASSWORD,
}


def invite(
    client: TestClient,
    auth_headers,
    first_name: str,
    email: str,
    shareholder: dict | None = None,
    tax_id: str | None = None,
):
    user_data = {
        "role": "user",
        "person_type": "individual",
        "first_name": first_name,
        "email": email,
        "tax_id": tax_id,
        "shareholder": shareholder,
    }
    return client.post(USERS_PATH, json=user_data, headers=auth_headers(UserRole.ADMIN))


@given("the mail server is configured")
def configure_mail_server(monkeypatch) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.example.com")
    monkeypatch.setattr(settings, "SMTP_FROM", "portal@example.com")
    monkeypatch.setattr(settings, "SMTP_USER", "")
    monkeypatch.setattr(settings, "FRONTEND_URL", FRONTEND_URL)


@given("the mail server rejects the messages")
def reject_messages(mail_server: FakeMailServer) -> None:
    mail_server.rejection = smtplib.SMTPDataError(554, b"Rejected")


@given(parsers.parse('an invited user "{email}"'), target_fixture="invited_user")
def invited_user(client: TestClient, auth_headers, email: str) -> dict:
    return invite(client, auth_headers, "Ana", email).json()


@given(parsers.parse('an invited shareholder "{email}"'), target_fixture="invited_user")
def invited_shareholder(client: TestClient, auth_headers, email: str) -> dict:
    return invite(client, auth_headers, "Ana", email, SHAREHOLDER_RECORD).json()


@given(parsers.parse('an invited shareholder "{email}" with the tax id "{tax_id}"'), target_fixture="invited_user")
def invited_shareholder_with_tax_id(client: TestClient, auth_headers, email: str, tax_id: str) -> dict:
    return invite(client, auth_headers, "Ana", email, SHAREHOLDER_RECORD, tax_id).json()


@given(parsers.parse('another user with the tax id "{tax_id}"'))
def another_user(db_session: Session, tax_id: str) -> None:
    db_session.add(
        AppUser(
            role=UserRole.USER,
            person_type=PersonType.INDIVIDUAL,
            first_name="Marta",
            last_name="Ruiz Soto",
            tax_id=tax_id,
            email="marta.ruiz@correo.es",
            password_hash="hash",
        )
    )
    db_session.commit()


@when(parsers.parse('an admin invites "{first_name}" with the email "{email}"'), target_fixture="response")
def invite_user(client: TestClient, auth_headers, first_name: str, email: str):
    return invite(client, auth_headers, first_name, email)


@when(
    parsers.parse('an admin invites "{first_name}" with the email "{email}" and a shareholder record'),
    target_fixture="response",
)
def invite_shareholder(client: TestClient, auth_headers, first_name: str, email: str):
    return invite(client, auth_headers, first_name, email, SHAREHOLDER_RECORD)


@when("the admin resets the password of the invited user", target_fixture="response")
def reset_password(client: TestClient, auth_headers, invited_user: dict):
    return client.patch(f"{USERS_PATH}/{invited_user['id']}/password", headers=auth_headers(UserRole.ADMIN))


@when("the invited user opens the activation link", target_fixture="response")
def open_activation_link(client: TestClient, invited_user: dict):
    return client.post(ACTIVATION_DETAILS_PATH, json={"token": invited_user["activation_token"]})


@when(parsers.parse('the invited user activates the account with the tax id "{tax_id}"'), target_fixture="response")
def activate_with_tax_id(client: TestClient, invited_user: dict, tax_id: str):
    activation_data = {**COMPLETION_DATA, "tax_id": tax_id, "token": invited_user["activation_token"]}
    return client.post(ACTIVATION_PATH, json=activation_data)


@when("the invited user activates the account without tax id", target_fixture="response")
def activate_without_tax_id(client: TestClient, invited_user: dict):
    return client.post(ACTIVATION_PATH, json={**COMPLETION_DATA, "token": invited_user["activation_token"]})


@when("the invited user activates the account without phone", target_fixture="response")
def activate_without_phone(client: TestClient, invited_user: dict):
    activation_data = {
        **COMPLETION_DATA,
        "phone": None,
        "tax_id": "12345678Z",
        "token": invited_user["activation_token"],
    }
    return client.post(ACTIVATION_PATH, json=activation_data)


@then("the created user has no tax id")
def check_no_tax_id(response) -> None:
    assert response.json()["tax_id"] is None


@then(parsers.parse('the activation email is sent to "{email}" with the link to the activation page'))
def check_activation_email(response, mail_server: FakeMailServer, email: str) -> None:
    body = response.json()
    assert body["activation_email_sent"] is True
    [message] = mail_server.sent_messages
    assert message["To"] == email
    assert f"{FRONTEND_URL}/activate?token={body['activation_token']}" in message.get_content()


@then("the activation email is reported as not sent")
def check_activation_email_not_sent(response) -> None:
    assert response.json()["activation_email_sent"] is False


@then(parsers.parse('the password reset email is sent to "{email}"'))
def check_password_reset_email(response, mail_server: FakeMailServer, email: str) -> None:
    body = response.json()
    assert body["activation_email_sent"] is True
    message = mail_server.sent_messages[-1]
    assert message["To"] == email
    assert message["Subject"] == PASSWORD_RESET_SUBJECT
    assert body["activation_token"] in message.get_content()


@then("the activation details ask for the personal data of a shareholder")
def check_activation_details(response) -> None:
    body = response.json()
    assert body["first_name"] == "Ana"
    assert body["needs_personal_data"] is True
    assert body["has_shareholder"] is True


@then(parsers.parse('the activation details show the tax id "{tax_id}" and still ask for the personal data'))
def check_partial_activation_details(response, tax_id: str) -> None:
    body = response.json()
    assert body["tax_id"] == tax_id
    assert body["needs_personal_data"] is True


@then(parsers.parse('the invited user has the tax id "{tax_id}"'))
def check_tax_id(client: TestClient, auth_headers, invited_user: dict, tax_id: str) -> None:
    response = client.get(f"{USERS_PATH}/{invited_user['id']}", headers=auth_headers(UserRole.ADMIN))
    assert response.json()["tax_id"] == tax_id


@then("the invited user can log in")
def check_login(client: TestClient, invited_user: dict) -> None:
    response = client.post(LOGIN_PATH, data={"username": invited_user["email"], "password": NEW_PASSWORD})
    assert response.status_code == 200
