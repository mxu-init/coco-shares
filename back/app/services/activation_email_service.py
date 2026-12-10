from app.core.config import settings
from app.core.exceptions import EmailDeliveryError
from app.core.security import ACTIVATION_TOKEN_EXPIRE_HOURS
from app.models.app_user_model import AppUser
from app.services import email_service

ACTIVATION_PAGE_PATH = "/activate"
INVITATION_SUBJECT = "Active su cuenta del portal del accionista de Cohispania"
INVITATION_BODY = (
    "Hola, {first_name}:\n\n"
    "Se ha creado su cuenta en el portal del accionista de Cohispania. "
    "Para activarla, complete sus datos y elija su contraseña en este enlace:\n\n"
    "{link}\n\n"
    "El enlace caduca en {expire_hours} horas. Si ha caducado, pida uno nuevo al administrador del portal."
)
PASSWORD_RESET_SUBJECT = "Elija una nueva contraseña para el portal del accionista de Cohispania"
PASSWORD_RESET_BODY = (
    "Hola, {first_name}:\n\n"
    "Se ha restablecido su contraseña del portal del accionista de Cohispania. "
    "Para elegir una nueva, entre en este enlace:\n\n"
    "{link}\n\n"
    "El enlace caduca en {expire_hours} horas. Si ha caducado, pida uno nuevo al administrador del portal."
)


def send_invitation_email(user: AppUser, activation_token: str) -> bool:
    return send_activation_email(user, activation_token, INVITATION_SUBJECT, INVITATION_BODY)


def send_password_reset_email(user: AppUser, activation_token: str) -> bool:
    return send_activation_email(user, activation_token, PASSWORD_RESET_SUBJECT, PASSWORD_RESET_BODY)


def send_activation_email(user: AppUser, activation_token: str, subject: str, body_template: str) -> bool:
    body = body_template.format(
        first_name=user.first_name,
        link=build_activation_link(activation_token),
        expire_hours=ACTIVATION_TOKEN_EXPIRE_HOURS,
    )
    try:
        email_service.send_email(user.email, subject, body)
    except EmailDeliveryError:
        return False
    return True


def build_activation_link(activation_token: str) -> str:
    return f"{settings.FRONTEND_URL.rstrip('/')}{ACTIVATION_PAGE_PATH}?token={activation_token}"
