"""split no_active_meeting text

Revision ID: 5c1e2f9a7b3d
Revises: 97d88cff3dda
Create Date: 2026-12-10 21:00:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = '5c1e2f9a7b3d'
down_revision: str | Sequence[str] | None = '97d88cff3dda'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PAGE_KEY = 'no_active_meeting'
OLD_TITLE = 'No hay ninguna junta convocada'
OLD_BODY = (
    'A la fecha de hoy, el Consejo de Administración no ha convocado ninguna Junta General de Accionistas. '
    'Antes de publicar cualquier junta en este portal, le enviaremos un correo electrónico o, en su defecto, '
    'una comunicación escrita.'
)
NEW_TITLE = 'Anuncio público sin junta convocada'
NEW_BODY = (
    'Antes de publicar en este portal cualquier Junta General de Accionistas, le enviaremos un correo '
    'electrónico o, en su defecto, una comunicación escrita. Así se cumple el principio de publicidad abierta '
    'de la convocatoria.\n\n'
    'Cuando la convocatoria aparezca en esta página, podrá consultar toda su documentación desde la zona '
    'privada del accionista.'
)

page_content = sa.table(
    'page_content',
    sa.column('page_key', sa.String),
    sa.column('title', sa.String),
    sa.column('body', sa.Text),
)


def replace_text(column_name: str, current_value: str, new_value: str) -> None:
    column = page_content.c[column_name]
    op.execute(
        page_content.update()
        .where(page_content.c.page_key == PAGE_KEY, column == current_value)
        .values({column_name: new_value})
    )


def upgrade() -> None:
    replace_text('title', OLD_TITLE, NEW_TITLE)
    replace_text('body', OLD_BODY, NEW_BODY)


def downgrade() -> None:
    replace_text('title', NEW_TITLE, OLD_TITLE)
    replace_text('body', NEW_BODY, OLD_BODY)
