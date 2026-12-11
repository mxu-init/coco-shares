"""create audit_report table

Revision ID: 6074825a47c6
Revises: e5635aa1bc3d
Create Date: 2026-12-11 03:43:11.190880

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = '6074825a47c6'
down_revision: str | Sequence[str] | None = 'e5635aa1bc3d'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        'audit_report',
        sa.Column('id', sa.Integer(), sa.Identity(always=False), nullable=False),
        sa.Column('uploaded_by', sa.Integer(), nullable=True),
        sa.Column('fiscal_year', sa.Integer(), nullable=False),
        sa.Column('auditor_name', sa.String(length=200), nullable=False),
        sa.Column('file_path', sa.String(length=500), nullable=False),
        sa.Column('uploaded_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(
            ['uploaded_by'],
            ['app_user.id'],
            name=op.f('fk_audit_report_uploaded_by_app_user'),
            ondelete='SET NULL',
        ),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_audit_report')),
    )
    op.create_index(op.f('ix_audit_report_uploaded_by'), 'audit_report', ['uploaded_by'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_audit_report_uploaded_by'), table_name='audit_report')
    op.drop_table('audit_report')
