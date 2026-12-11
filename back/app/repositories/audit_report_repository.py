from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.audit_report_model import AuditReport


def list_all(db: Session) -> list[AuditReport]:
    stmt = select(AuditReport).order_by(AuditReport.fiscal_year.desc(), AuditReport.id.desc())
    return list(db.scalars(stmt))


def get_by_id(db: Session, audit_report_id: int) -> AuditReport | None:
    return db.get(AuditReport, audit_report_id)


def add(db: Session, audit_report: AuditReport) -> AuditReport:
    db.add(audit_report)
    db.commit()
    db.refresh(audit_report)
    return audit_report


def save(db: Session, audit_report: AuditReport) -> AuditReport:
    db.commit()
    db.refresh(audit_report)
    return audit_report


def delete(db: Session, audit_report: AuditReport) -> None:
    db.delete(audit_report)
    db.commit()
