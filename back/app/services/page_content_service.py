from sqlalchemy.orm import Session

from app.core.enums import PageKey
from app.core.exceptions import NotFoundError
from app.models.app_user_model import AppUser
from app.models.page_content_model import PageContent
from app.repositories import page_content_repository
from app.schemas.page_content_schema import PageContentUpdate

PAGE_TEXT_NOT_FOUND_MESSAGE = "Texto no encontrado"


def list_page_contents(db: Session) -> list[PageContent]:
    return page_content_repository.find_all(db)


def get_shareholder_info(db: Session) -> PageContent:
    return get_existing_page_content(db, PageKey.SHAREHOLDER_INFO)


def get_audit_firm(db: Session) -> PageContent:
    return get_existing_page_content(db, PageKey.AUDIT_FIRM)


def update_page_content(
    db: Session, page_key: str, page_content_data: PageContentUpdate, current_user: AppUser
) -> PageContent:
    page_content = get_existing_page_content(db, page_key)
    for field_name, value in page_content_data.model_dump(exclude_unset=True).items():
        setattr(page_content, field_name, value)
    page_content.updated_by = current_user.id
    return page_content_repository.save(db, page_content)


def get_existing_page_content(db: Session, page_key: str) -> PageContent:
    page_content = page_content_repository.find_by_page_key(db, page_key)
    if page_content is None:
        raise NotFoundError(PAGE_TEXT_NOT_FOUND_MESSAGE)
    return page_content
