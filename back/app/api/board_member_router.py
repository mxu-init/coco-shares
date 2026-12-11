from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.board_member_model import BoardMember
from app.schemas.board_member_schema import BoardMemberCreate, BoardMemberRead, BoardMemberUpdate
from app.services import board_member_service

router = APIRouter(prefix="/board-members", tags=["board-members"])


@router.get(
    "",
    response_model=list[BoardMemberRead],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)
def list_board_members(db: Session = Depends(get_db)) -> list[BoardMember]:
    return board_member_service.list_board_members(db)


@router.post(
    "",
    response_model=BoardMemberRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def create_board_member(board_member_data: BoardMemberCreate, db: Session = Depends(get_db)) -> BoardMember:
    return board_member_service.create_board_member(db, board_member_data)


@router.patch(
    "/{board_member_id}",
    response_model=BoardMemberRead,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def update_board_member(
    board_member_id: int, changes: BoardMemberUpdate, db: Session = Depends(get_db)
) -> BoardMember:
    return board_member_service.update_board_member(db, board_member_id, changes)


@router.delete(
    "/{board_member_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def delete_board_member(board_member_id: int, db: Session = Depends(get_db)) -> None:
    board_member_service.delete_board_member(db, board_member_id)
