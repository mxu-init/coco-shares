from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.enums import PageKey, UserRole
from app.models import PageContent

scenarios("shareholder_info.feature")

SHAREHOLDER_INFO_PATH = "/api/v1/page-contents/shareholder-info"
SHAREHOLDER_INFO_TITLE = "Información para los accionistas"
SHAREHOLDER_INFO_BODY = "Puede contactar con la sociedad para cualquier consulta"


@given("the information for the shareholders")
def shareholder_info(db_session: Session) -> None:
    db_session.add(
        PageContent(page_key=PageKey.SHAREHOLDER_INFO, title=SHAREHOLDER_INFO_TITLE, body=SHAREHOLDER_INFO_BODY)
    )
    db_session.commit()


@when(parsers.parse('a "{role}" requests the information for the shareholders'), target_fixture="response")
def request_shareholder_info(client, auth_headers, role: str):
    return client.get(SHAREHOLDER_INFO_PATH, headers=auth_headers(UserRole(role)))


@when("the information for the shareholders is requested without a token", target_fixture="response")
def request_without_token(client):
    return client.get(SHAREHOLDER_INFO_PATH)


@then("the response includes the title and the body of the information")
def check_shareholder_info(response) -> None:
    assert response.json() == {"title": SHAREHOLDER_INFO_TITLE, "body": SHAREHOLDER_INFO_BODY}
