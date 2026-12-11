from datetime import date

from sqlalchemy import CheckConstraint, Date, Identity, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

FULL_NAME_MAX_LENGTH = 200
POSITION_MAX_LENGTH = 100
DIRECTOR_TYPE_MAX_LENGTH = 100


class BoardMember(Base):
    __tablename__ = "board_member"
    __table_args__ = (
        CheckConstraint(
            "last_reelected_at IS NULL OR last_reelected_at >= first_appointed_at",
            name="reelection_not_before_appointment",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, Identity(), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(FULL_NAME_MAX_LENGTH))
    position: Mapped[str] = mapped_column(String(POSITION_MAX_LENGTH))
    director_type: Mapped[str | None] = mapped_column(String(DIRECTOR_TYPE_MAX_LENGTH))
    first_appointed_at: Mapped[date] = mapped_column(Date)
    last_reelected_at: Mapped[date | None] = mapped_column(Date)
