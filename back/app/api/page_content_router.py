from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.models.page_content_model import PageContent
from app.schemas.page_content_schema import PageContentRead, PageContentUpdate, PageTextRead
from app.services import page_content_service

router = APIRouter(
    prefix="/page-contents",
    tags=["page-contents"],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)


@router.get(
    "",
    response_model=list[PageContentRead],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER))],
)
def read_page_contents(db: Session = Depends(get_db)) -> list[PageContent]:
    return page_content_service.list_page_contents(db)


@router.get("/shareholder-info", response_model=PageTextRead)
def read_shareholder_info(db: Session = Depends(get_db)) -> PageContent:
    return page_content_service.get_shareholder_info(db)


@router.get("/audit-firm", response_model=PageTextRead)
def read_audit_firm(db: Session = Depends(get_db)) -> PageContent:
    return page_content_service.get_audit_firm(db)


@router.patch("/{page_key}", response_model=PageContentRead)
def update_page_content(
    page_key: str,
    page_content_data: PageContentUpdate,
    current_user: AppUser = Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER)),
    db: Session = Depends(get_db),
) -> PageContent:
    return page_content_service.update_page_content(db, page_key, page_content_data, current_user)
