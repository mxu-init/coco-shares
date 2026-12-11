from fastapi import APIRouter

from app.api import (
    activation_router,
    app_user_router,
    audit_report_router,
    auth_router,
    board_member_router,
    document_file_router,
    document_router,
    health_router,
    meeting_router,
    page_content_router,
    public_meeting_router,
    representation_form_router,
    shareholder_router,
    user_shareholder_router,
)
from app.core.config import settings

api_router = APIRouter(prefix=settings.API_V1_PREFIX)
api_router.include_router(health_router.router)
api_router.include_router(app_user_router.router)
api_router.include_router(auth_router.router)
api_router.include_router(activation_router.router)
api_router.include_router(shareholder_router.router)
api_router.include_router(user_shareholder_router.router)
api_router.include_router(meeting_router.router)
api_router.include_router(public_meeting_router.router)
api_router.include_router(page_content_router.router)
api_router.include_router(document_router.router)
api_router.include_router(document_file_router.router)
api_router.include_router(representation_form_router.router)
api_router.include_router(board_member_router.router)
api_router.include_router(audit_report_router.router)
