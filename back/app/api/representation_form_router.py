from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, require_roles
from app.core.enums import UserRole
from app.models.app_user_model import AppUser
from app.models.representation_form_model import RepresentationForm
from app.schemas.representation_form_schema import MyRepresentationFormRead, RepresentationFormRead
from app.services import representation_form_service

router = APIRouter(
    prefix="/meetings/{meeting_id}/representation-forms",
    tags=["representation-forms"],
)


@router.get("/me", response_model=MyRepresentationFormRead)
def read_my_representation_form(
    meeting_id: int,
    current_user: AppUser = Depends(require_roles(UserRole.USER)),
    db: Session = Depends(get_db),
) -> MyRepresentationFormRead:
    return representation_form_service.get_my_representation_form(db, meeting_id, current_user)


@router.post("", response_model=RepresentationFormRead, status_code=status.HTTP_201_CREATED)
def send_representation_form(
    meeting_id: int,
    file: UploadFile = File(...),
    current_user: AppUser = Depends(require_roles(UserRole.USER)),
    db: Session = Depends(get_db),
) -> RepresentationForm:
    return representation_form_service.send_representation_form(db, meeting_id, current_user, file.file)
