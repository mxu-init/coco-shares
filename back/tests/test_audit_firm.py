from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.enums import PageKey, UserRole
from app.models import PageContent

scenarios("audit_firm.feature")

AUDIT_FIRM_PATH = "/api/v1/page-contents/audit-firm"
AUDIT_FIRM_EDIT_PATH = f"/api/v1/page-contents/{PageKey.AUDIT_FIRM}"
AUDIT_FIRM_TITLE = "Firma auditora"


@given(parsers.parse('the audit firm is "{firm}"'))
def audit_firm(db_session: Session, firm: str) -> None:
    db_session.add(PageContent(page_key=PageKey.AUDIT_FIRM, title=AUDIT_FIRM_TITLE, body=firm))
    db_session.commit()


@when(parsers.parse('a "{role}" requests the audit firm'), target_fixture="response")
def request_audit_firm(client, auth_headers, role: str):
    return client.get(AUDIT_FIRM_PATH, headers=auth_headers(UserRole(role)))


@when("the audit firm is requested without a token", target_fixture="response")
def request_without_token(client):
    return client.get(AUDIT_FIRM_PATH)


@when(parsers.parse('a "{role}" changes the audit firm to "{firm}"'), target_fixture="response")
def change_audit_firm(client, auth_headers, role: str, firm: str):
    return client.patch(AUDIT_FIRM_EDIT_PATH, json={"body": firm}, headers=auth_headers(UserRole(role)))


@then(parsers.parse('the audit firm read is "{firm}"'))
def check_audit_firm(client, auth_headers, firm: str) -> None:
    response = client.get(AUDIT_FIRM_PATH, headers=auth_headers(UserRole.USER))
    assert response.json() == {"title": AUDIT_FIRM_TITLE, "body": firm}
