from sqlalchemy.orm import Session

from app.core.enums import PageKey
from app.core.exceptions import NotFoundError
from app.models.page_content_model import PageContent
from app.repositories import page_content_repository

PAGE_TEXT_NOT_FOUND_MESSAGE = "Texto no encontrado"


def get_shareholder_info(db: Session) -> PageContent:
    page_content = page_content_repository.find_by_page_key(db, PageKey.SHAREHOLDER_INFO)
    if page_content is None:
        raise NotFoundError(PAGE_TEXT_NOT_FOUND_MESSAGE)
    return page_content
