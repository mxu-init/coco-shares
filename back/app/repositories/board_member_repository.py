from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.board_member_model import BoardMember


def list_all(db: Session) -> list[BoardMember]:
    stmt = select(BoardMember).order_by(BoardMember.first_appointed_at, BoardMember.id)
    return list(db.scalars(stmt))


def get_by_id(db: Session, board_member_id: int) -> BoardMember | None:
    return db.get(BoardMember, board_member_id)


def add(db: Session, board_member: BoardMember) -> BoardMember:
    db.add(board_member)
    db.commit()
    db.refresh(board_member)
    return board_member


def save(db: Session, board_member: BoardMember) -> BoardMember:
    db.commit()
    db.refresh(board_member)
    return board_member


def delete(db: Session, board_member: BoardMember) -> None:
    db.delete(board_member)
    db.commit()
