import json

from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.enums import PageKey, UserRole
from app.models import AppUser, PageContent
from app.repositories import page_content_repository

scenarios("page_content_edit.feature")

PAGE_CONTENTS_PATH = "/api/v1/page-contents"
INITIAL_TITLE = "Título inicial"
INITIAL_BODY = "Texto inicial"


@given("the editable page texts")
def editable_page_texts(db_session: Session) -> None:
    db_session.add_all(PageContent(page_key=page_key, title=INITIAL_TITLE, body=INITIAL_BODY) for page_key in PageKey)
    db_session.commit()


@when(parsers.re(r'an? "(?P<role>\w+)" lists the editable texts'), target_fixture="response")
def list_texts(client, auth_headers, role: str):
    return client.get(PAGE_CONTENTS_PATH, headers=auth_headers(UserRole(role)))


@when(
    parsers.re(
        r'an? "(?P<role>\w+)" changes the (?P<field_name>body|title) of "(?P<page_key>\w+)" to "(?P<value>[^"]+)"'
    ),
    target_fixture="response",
)
def change_text(client, auth_headers, role: str, field_name: str, page_key: str, value: str):
    return client.patch(
        f"{PAGE_CONTENTS_PATH}/{page_key}", json={field_name: value}, headers=auth_headers(UserRole(role))
    )


@when(parsers.re(r'an? "(?P<role>\w+)" sends (?P<payload>\{.+\}) for "(?P<page_key>\w+)"'), target_fixture="response")
def send_payload(client, auth_headers, role: str, payload: str, page_key: str):
    return client.patch(
        f"{PAGE_CONTENTS_PATH}/{page_key}", json=json.loads(payload), headers=auth_headers(UserRole(role))
    )


@when(parsers.parse('the body of "{page_key}" is changed without a token'), target_fixture="response")
def change_without_token(client, page_key: str):
    return client.patch(f"{PAGE_CONTENTS_PATH}/{page_key}", json={"body": "Texto nuevo"})


@then("the response includes every editable text")
def check_listed_texts(response) -> None:
    listed_keys = [page_content["page_key"] for page_content in response.json()]
    assert sorted(listed_keys) == sorted(PageKey)


@then(parsers.re(r'the (?P<field_name>body|title) of "(?P<page_key>\w+)" is "(?P<value>[^"]+)"'))
def check_saved_text(db_session: Session, field_name: str, page_key: str, value: str) -> None:
    page_content = page_content_repository.find_by_page_key(db_session, page_key)
    db_session.refresh(page_content)
    assert getattr(page_content, field_name) == value


@then(parsers.parse('the text "{page_key}" records who edited it'))
def check_editor(db_session: Session, page_key: str) -> None:
    editor_id = db_session.scalar(select(AppUser.id))
    assert page_content_repository.find_by_page_key(db_session, page_key).updated_by == editor_id
