from sqlalchemy.orm import Session

from app.core.enums import PersonType, UserRole
from app.core.exceptions import ConflictError, InvalidDataError, NotFoundError
from app.core.tax_id_validators import is_valid_dni_or_nie, is_valid_nif
from app.core.security import create_activation_token, generate_unusable_password, hash_password
from app.models.app_user_model import AppUser
from app.models.shareholder_model import Shareholder
from app.schemas.app_user_schema import (
    ProfileUpdate,
    RepresentativeUpdate,
    UserCreate,
    UserCreatedRead,
    UserDetailRead,
    UserPageRead,
    UserPersonalData,
)
from app.repositories import app_user_repository


DUPLICATED_EMAIL_MESSAGE = "Ya existe un usuario con ese email"
DUPLICATED_TAX_ID_MESSAGE = "Ya existe un usuario con ese NIF"
MISSING_SHAREHOLDER_MESSAGE = "No tienes ficha de accionista"

def list_users(
    db: Session,
    *,
    search: str | None,
    role: UserRole | None,
    person_type: PersonType | None,
    is_active: bool | None,
    page: int,
    size: int,
) -> UserPageRead:
    items, total = app_user_repository.list_paginated(
        db,
        search=search,
        role=role,
        person_type=person_type,
        is_active=is_active,
        page=page,
        size=size,
    )
    return UserPageRead(items=items, total=total, page=page, size=size)


def find_active_user(db: Session, user_id: int) -> AppUser | None:
    user = app_user_repository.find_by_id(db, user_id)
    if user is None or not user.is_active:
        return None
    return user


def get_user(db: Session, user_id: int) -> AppUser:
    user = app_user_repository.get_detail_by_id(db, user_id)
    if user is None:
        raise NotFoundError("Usuario no encontrado")
    return user


def create_user(db: Session, user_data: UserCreate) -> UserCreatedRead:
    apply_person_type_rules(user_data)
    ensure_shareholder_has_contact(user_data, has_shareholder=user_data.shareholder is not None)
    ensure_email_is_unique(db, user_data.email)
    ensure_tax_id_is_unique(db, user_data.tax_id)
    user = app_user_repository.add(db, build_user(user_data))
    created_user = UserDetailRead.model_validate(user)
    activation_token = create_activation_token(user.id, user.password_hash)
    return UserCreatedRead(**created_user.model_dump(), activation_token=activation_token)


def update_profile(db: Session, user: AppUser, profile_data: ProfileUpdate) -> AppUser:
    ensure_user_has_shareholder_to_update(user, profile_data)
    personal_data = merge_personal_data(user, profile_data)
    apply_person_type_rules(personal_data)
    ensure_shareholder_has_contact(personal_data, has_shareholder=user.shareholder is not None)
    ensure_tax_id_is_unique(db, personal_data.tax_id, excluded_user_id=user.id)
    apply_profile_changes(user, personal_data, profile_data.shareholder)
    return app_user_repository.save(db, user)


def ensure_user_has_shareholder_to_update(user: AppUser, profile_data: ProfileUpdate) -> None:
    if profile_data.shareholder is not None and user.shareholder is None:
        raise InvalidDataError(MISSING_SHAREHOLDER_MESSAGE)


def merge_personal_data(user: AppUser, profile_data: ProfileUpdate) -> UserPersonalData:
    current_data = {field: getattr(user, field) for field in UserPersonalData.model_fields}
    changes = profile_data.model_dump(exclude_unset=True, exclude={"shareholder"})
    return UserPersonalData.model_validate({**current_data, **changes})


def apply_profile_changes(
    user: AppUser, personal_data: UserPersonalData, representative_data: RepresentativeUpdate | None
) -> None:
    for field, value in personal_data.model_dump().items():
        setattr(user, field, value)
    if representative_data is None:
        return
    for field, value in representative_data.model_dump(exclude_unset=True).items():
        setattr(user.shareholder, field, value)


def apply_person_type_rules(personal_data: UserPersonalData) -> None:
    if personal_data.person_type == PersonType.INDIVIDUAL:
        ensure_individual_is_valid(personal_data)
    else:
        ensure_legal_entity_is_valid(personal_data)


def ensure_individual_is_valid(personal_data: UserPersonalData) -> None:
    if not personal_data.last_name or not is_valid_dni_or_nie(personal_data.tax_id):
        raise InvalidDataError()


def ensure_legal_entity_is_valid(personal_data: UserPersonalData) -> None:
    personal_data.last_name = None
    if not is_valid_nif(personal_data.tax_id):
        raise InvalidDataError()


def ensure_shareholder_has_contact(personal_data: UserPersonalData, has_shareholder: bool) -> None:
    if has_shareholder and not (personal_data.phone and personal_data.address):
        raise InvalidDataError()


def ensure_email_is_unique(db: Session, email: str) -> None:
    if app_user_repository.find_by_email(db, email) is not None:
        raise ConflictError(DUPLICATED_EMAIL_MESSAGE)


def ensure_tax_id_is_unique(db: Session, tax_id: str, excluded_user_id: int | None = None) -> None:
    existing_user = app_user_repository.find_by_tax_id(db, tax_id)
    if existing_user is not None and existing_user.id != excluded_user_id:
        raise ConflictError(DUPLICATED_TAX_ID_MESSAGE)


def build_user(user_data: UserCreate) -> AppUser:
    user = AppUser(
        **user_data.model_dump(exclude={"shareholder"}),
        password_hash=hash_password(generate_unusable_password()),
    )
    if user_data.shareholder is not None:
        user.shareholder = Shareholder(**user_data.shareholder.model_dump())
    return user
