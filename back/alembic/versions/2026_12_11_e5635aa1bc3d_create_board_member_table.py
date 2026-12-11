"""create board_member table

Revision ID: e5635aa1bc3d
Revises: 5c1e2f9a7b3d
Create Date: 2026-12-11 03:11:45.334428

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = 'e5635aa1bc3d'
down_revision: str | Sequence[str] | None = '5c1e2f9a7b3d'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        'board_member',
        sa.Column('id', sa.Integer(), sa.Identity(always=False), nullable=False),
        sa.Column('full_name', sa.String(length=200), nullable=False),
        sa.Column('position', sa.String(length=100), nullable=False),
        sa.Column('director_type', sa.String(length=100), nullable=True),
        sa.Column('first_appointed_at', sa.Date(), nullable=False),
        sa.Column('last_reelected_at', sa.Date(), nullable=True),
        sa.CheckConstraint(
            'last_reelected_at IS NULL OR last_reelected_at >= first_appointed_at',
            name=op.f('ck_board_member_reelection_not_before_appointment'),
        ),
        sa.PrimaryKeyConstraint('id', name=op.f('pk_board_member')),
    )


def downgrade() -> None:
    op.drop_table('board_member')
