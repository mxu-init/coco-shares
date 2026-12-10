"""make app_user tax_id nullable

Revision ID: 97d88cff3dda
Revises: 13b7c0aa59d5
Create Date: 2026-12-10 13:30:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = '97d88cff3dda'
down_revision: str | Sequence[str] | None = '13b7c0aa59d5'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column('app_user', 'tax_id', existing_type=sa.String(length=20), nullable=True)


def downgrade() -> None:
    op.alter_column('app_user', 'tax_id', existing_type=sa.String(length=20), nullable=False)
