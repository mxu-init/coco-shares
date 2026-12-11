from datetime import date

from sqlalchemy.orm import Session

from app.models.board_member_model import BoardMember
from app.repositories import board_member_repository

SAMPLE_BOARD_MEMBERS = (
    ("Fernando Álvarez Soto", "Presidente", "Consejero delegado", date(1991, 6, 22), date(2022, 6, 29)),
    ("Isabel Romero Pardo", "Consejera", "Consejera", date(2015, 6, 29), date(2021, 4, 5)),
    ("Raquel Domínguez León", "Secretaria", "No consejera", date(2025, 6, 27), None),
    ("Miguel Torres Blanco", "Consejero", "Consejero", date(2026, 3, 26), None),
)


def seed_board_members(session: Session) -> None:
    if board_member_repository.has_any(session):
        return
    board_member_repository.add_all(
        session,
        [
            BoardMember(
                full_name=full_name,
                position=position,
                director_type=director_type,
                first_appointed_at=first_appointed_at,
                last_reelected_at=last_reelected_at,
            )
            for full_name, position, director_type, first_appointed_at, last_reelected_at in SAMPLE_BOARD_MEMBERS
        ],
    )
