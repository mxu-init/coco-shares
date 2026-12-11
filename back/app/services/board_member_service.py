from fastapi.exceptions import RequestValidationError
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.models.board_member_model import BoardMember
from app.repositories import board_member_repository
from app.schemas.board_member_schema import BoardMemberCreate, BoardMemberUpdate

BOARD_MEMBER_NOT_FOUND_MESSAGE = "Consejero no encontrado"
EDITABLE_BOARD_MEMBER_FIELDS = tuple(BoardMemberCreate.model_fields)


def list_board_members(db: Session) -> list[BoardMember]:
    return board_member_repository.list_all(db)


def create_board_member(db: Session, board_member_data: BoardMemberCreate) -> BoardMember:
    return board_member_repository.add(db, BoardMember(**board_member_data.model_dump()))


def update_board_member(db: Session, board_member_id: int, changes: BoardMemberUpdate) -> BoardMember:
    board_member = get_board_member(db, board_member_id)
    board_member_data = merge_board_member_changes(board_member, changes)
    for field, value in board_member_data.model_dump().items():
        setattr(board_member, field, value)
    return board_member_repository.save(db, board_member)


def delete_board_member(db: Session, board_member_id: int) -> None:
    board_member_repository.delete(db, get_board_member(db, board_member_id))


def get_board_member(db: Session, board_member_id: int) -> BoardMember:
    board_member = board_member_repository.get_by_id(db, board_member_id)
    if board_member is None:
        raise NotFoundError(BOARD_MEMBER_NOT_FOUND_MESSAGE)
    return board_member


def merge_board_member_changes(board_member: BoardMember, changes: BoardMemberUpdate) -> BoardMemberCreate:
    board_member_values = {field: getattr(board_member, field) for field in EDITABLE_BOARD_MEMBER_FIELDS}
    board_member_values.update(changes.model_dump(exclude_unset=True))
    try:
        return BoardMemberCreate.model_validate(board_member_values)
    except ValidationError as error:
        raise RequestValidationError(error.errors(include_url=False)) from None
