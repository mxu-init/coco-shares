from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.schemas.activation_schema import ActivationDetailsRead, ActivationRequest, ActivationTokenRequest
from app.services import activation_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/activate", status_code=status.HTTP_204_NO_CONTENT)
def activate_account(activation_data: ActivationRequest, db: Session = Depends(get_db)) -> None:
    activation_service.activate_account(db, activation_data)


@router.post("/activation-details", response_model=ActivationDetailsRead)
def get_activation_details(token_data: ActivationTokenRequest, db: Session = Depends(get_db)) -> ActivationDetailsRead:
    return activation_service.get_activation_details(db, token_data.token)
