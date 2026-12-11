from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, ForeignKey, Identity, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.app_user_model import AppUser

AUDITOR_NAME_MAX_LENGTH = 200
FILE_PATH_MAX_LENGTH = 500


class AuditReport(Base):
    __tablename__ = "audit_report"

    id: Mapped[int] = mapped_column(Integer, Identity(), primary_key=True)
    uploaded_by: Mapped[int | None] = mapped_column(ForeignKey("app_user.id", ondelete="SET NULL"), index=True)
    fiscal_year: Mapped[int] = mapped_column(Integer)
    auditor_name: Mapped[str] = mapped_column(String(AUDITOR_NAME_MAX_LENGTH))
    file_path: Mapped[str] = mapped_column(String(FILE_PATH_MAX_LENGTH))
    uploaded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    uploader: Mapped["AppUser | None"] = relationship(back_populates="uploaded_audit_reports")
