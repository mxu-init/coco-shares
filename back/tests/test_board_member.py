import json
from datetime import date

from pytest_bdd import given, parsers, scenarios, then, when
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.enums import UserRole
from app.models import BoardMember

scenarios("board_member.feature")

BOARD_MEMBERS_PATH = "/api/v1/board-members"
UNKNOWN_BOARD_MEMBER_ID = 999999
NO_DATE = "none"


def board_member_path(board_member_id: int) -> str:
    return f"{BOARD_MEMBERS_PATH}/{board_member_id}"


def optional_date(value: str) -> str | None:
    return None if value == NO_DATE else value


@given(
    parsers.parse('the board has a member "{full_name}" appointed on {appointed}'),
    target_fixture="board_member",
)
def add_board_member(db_session: Session, full_name: str, appointed: str) -> BoardMember:
    board_member = BoardMember(
        full_name=full_name, position="Consejera", first_appointed_at=date.fromisoformat(appointed)
    )
    db_session.add(board_member)
    db_session.commit()
    return board_member


@given(parsers.parse("the board member was reelected on {reelected}"))
def set_reelection(db_session: Session, board_member: BoardMember, reelected: str) -> None:
    board_member.last_reelected_at = date.fromisoformat(reelected)
    db_session.commit()


@given(parsers.parse('a "{role}" is logged in'), target_fixture="headers")
def role_headers(auth_headers, role: str) -> dict[str, str]:
    return auth_headers(UserRole(role))


@given("nobody is logged in", target_fixture="headers")
def no_headers() -> dict[str, str]:
    return {}


@when("the board members are listed", target_fixture="response")
def list_board_members(client, headers):
    return client.get(BOARD_MEMBERS_PATH, headers=headers)


@when(
    parsers.parse(
        'a board member "{full_name}" is created as "{position}" appointed on {appointed} and reelected on {reelected}'
    ),
    target_fixture="response",
)
def create_board_member(client, headers, full_name: str, position: str, appointed: str, reelected: str):
    body = {
        "full_name": full_name,
        "position": position,
        "first_appointed_at": appointed,
        "last_reelected_at": optional_date(reelected),
    }
    return client.post(BOARD_MEMBERS_PATH, json=body, headers=headers)


@when("a board member is created with the body:", target_fixture="response")
def create_board_member_with_body(client, headers, docstring: str):
    return client.post(BOARD_MEMBERS_PATH, json=json.loads(docstring), headers=headers)


@when("the board member is edited with the body:", target_fixture="response")
def edit_board_member(client, headers, board_member: BoardMember, docstring: str):
    return client.patch(board_member_path(board_member.id), json=json.loads(docstring), headers=headers)


@when("the board member with id 999999 is edited", target_fixture="response")
def edit_unknown_board_member(client, headers):
    return client.patch(board_member_path(UNKNOWN_BOARD_MEMBER_ID), json={"position": "Vocal"}, headers=headers)


@when("the board member is deleted", target_fixture="response")
def delete_board_member(client, headers, board_member: BoardMember):
    return client.delete(board_member_path(board_member.id), headers=headers)


@when("the board member with id 999999 is deleted", target_fixture="response")
def delete_unknown_board_member(client, headers):
    return client.delete(board_member_path(UNKNOWN_BOARD_MEMBER_ID), headers=headers)


@then(parsers.parse('the listed board members are "{names}"'))
def check_listed_names(response, names: str) -> None:
    assert [member["full_name"] for member in response.json()] == names.split(", ")


@then(parsers.parse("the board has {total:d} members"))
def check_board_size(db_session: Session, total: int) -> None:
    assert db_session.scalar(select(func.count()).select_from(BoardMember)) == total


@then(parsers.parse('the created board member has the director type "{director_type}"'))
def check_director_type(response, director_type: str) -> None:
    assert response.json()["director_type"] == director_type


@then(parsers.parse('the invalid field is "{field}"'))
def check_invalid_field(response, field: str) -> None:
    assert [error["loc"][-1] for error in response.json()["errors"]] == [field]


@then(parsers.parse('the error message is "{message}"'))
def check_error_message(response, message: str) -> None:
    assert [error["msg"] for error in response.json()["errors"]] == [f"Value error, {message}"]


@then(parsers.parse('the board member has the position "{position}" and was reelected on {reelected}'))
def check_edited_member(db_session: Session, board_member: BoardMember, position: str, reelected: str) -> None:
    db_session.refresh(board_member)
    assert board_member.position == position
    assert board_member.last_reelected_at == date.fromisoformat(reelected)


@then("the board member has no reelection date")
def check_no_reelection(db_session: Session, board_member: BoardMember) -> None:
    db_session.refresh(board_member)
    assert board_member.last_reelected_at is None
