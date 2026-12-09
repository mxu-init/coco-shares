from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.page_content_model import PageContent
from app.schemas.page_content_schema import PageTextRead
from app.services import page_content_service

router = APIRouter(
    prefix="/page-content",
    tags=["page-content"],
    dependencies=[Depends(require_roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.USER))],
)


@router.get("/shareholder-info", response_model=PageTextRead)
def read_shareholder_info(db: Session = Depends(get_db)) -> PageContent:
    return page_content_service.get_shareholder_info(db)
