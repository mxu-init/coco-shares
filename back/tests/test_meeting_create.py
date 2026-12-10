from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.enums import MeetingStatus, PageKey, UserRole
from app.models import Document, PageContent
from app.services.meeting_service import REPRESENTATION_TEMPLATE_TITLE

scenarios("meeting_create.feature")

MEETINGS_PATH = "/api/v1/meetings"
DEFAULT_TEXTS_PATH = f"{MEETINGS_PATH}/default-texts"
DEFAULT_ANNOUNCEMENT = "Anuncio de convocatoria por defecto"
DEFAULT_LEGAL_TERMS = "Marco legal por defecto"
FIRST_CALL_START = datetime.now(UTC) + timedelta(days=30)
FIRST_CALL = {"starts_at": FIRST_CALL_START.isoformat(), "location": "Av. de Europa 34, 28023 Madrid"}
SECOND_CALL = {
    "starts_at": (FIRST_CALL_START + timedelta(days=1)).isoformat(),
    "online_url": "https://reunion.example.com/junta",
}
EARLIER_SECOND_CALL = {**SECOND_CALL, "starts_at": (FIRST_CALL_START - timedelta(days=1)).isoformat()}
PAST_FIRST_CALL = {**FIRST_CALL, "starts_at": (datetime.now(UTC) - timedelta(days=1)).isoformat()}
MEETING_TEXTS = {"announcement": "Anuncio de la junta", "legal_terms": "Marco legal de la junta"}
MEETING = {
    "type": "ordinary",
    "title": "Junta General Ordinaria 2027",
    **MEETING_TEXTS,
    "first_call": FIRST_CALL,
    "second_call": SECOND_CALL,
}


@given("the default meeting texts exist")
def create_default_texts(db_session: Session) -> None:
    db_session.add_all(
        [
            PageContent(page_key=PageKey.DEFAULT_ANNOUNCEMENT, title="Anuncio", body=DEFAULT_ANNOUNCEMENT),
            PageContent(page_key=PageKey.DEFAULT_LEGAL_TERMS, title="Marco legal", body=DEFAULT_LEGAL_TERMS),
        ]
    )
    db_session.commit()


@given("the representation template file is missing")
def remove_representation_template(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "REPRESENTATION_TEMPLATE_PATH", str(tmp_path / "missing.pdf"))


@when(parsers.parse("a {role} creates a meeting with both calls"), target_fixture="response")
def create_meeting(client, auth_headers, role: str):
    return client.post(MEETINGS_PATH, json=MEETING, headers=auth_headers(UserRole(role)))


@when("a manager creates a meeting without first call", target_fixture="response")
def create_meeting_without_first_call(client, auth_headers):
    meeting = {field: value for field, value in MEETING.items() if field != "first_call"}
    return client.post(MEETINGS_PATH, json=meeting, headers=auth_headers(UserRole.MANAGER))


@when("a manager creates a meeting with the second call before the first call", target_fixture="response")
def create_meeting_with_earlier_second_call(client, auth_headers):
    meeting = {**MEETING, "second_call": EARLIER_SECOND_CALL}
    return client.post(MEETINGS_PATH, json=meeting, headers=auth_headers(UserRole.MANAGER))


@when("a manager creates a meeting with the first call in the past", target_fixture="response")
def create_meeting_with_past_first_call(client, auth_headers):
    meeting = {**MEETING, "first_call": PAST_FIRST_CALL}
    return client.post(MEETINGS_PATH, json=meeting, headers=auth_headers(UserRole.MANAGER))


@when("a manager creates a meeting without texts", target_fixture="response")
def create_meeting_without_texts(client, auth_headers):
    meeting = {field: value for field, value in MEETING.items() if field not in MEETING_TEXTS}
    return client.post(MEETINGS_PATH, json=meeting, headers=auth_headers(UserRole.MANAGER))


@when(parsers.parse("a {role} requests the default meeting texts"), target_fixture="response")
def request_default_texts(client, auth_headers, role: str):
    return client.get(DEFAULT_TEXTS_PATH, headers=auth_headers(UserRole(role)))


@then("the meeting is created as a draft with both calls")
def check_draft_meeting(response) -> None:
    body = response.json()
    assert body["status"] == MeetingStatus.DRAFT
    assert [call["call_number"] for call in body["calls"]] == [1, 2]
    assert body["calls"][0]["location"] == FIRST_CALL["location"]
    assert body["calls"][1]["online_url"] == SECOND_CALL["online_url"]


@then("the meeting has the default texts")
def check_default_texts(response) -> None:
    body = response.json()
    assert body["announcement"] == DEFAULT_ANNOUNCEMENT
    assert body["legal_terms"] == DEFAULT_LEGAL_TERMS


@then("the meeting includes the blank representation template")
def check_representation_template(response, db_session: Session) -> None:
    documents = response.json()["documents"]
    assert [document["title"] for document in documents] == [REPRESENTATION_TEMPLATE_TITLE]
    stored_document = db_session.get(Document, documents[0]["id"])
    stored_file = Path(settings.UPLOAD_DIR) / stored_document.file_path
    assert stored_file.read_bytes() == Path(settings.REPRESENTATION_TEMPLATE_PATH).read_bytes()


@then("the meeting has no documents")
def check_no_documents(response) -> None:
    assert response.json()["documents"] == []
