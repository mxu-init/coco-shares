from collections.abc import Callable
from typing import Any, TypeVar

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.enums import PersonType, UserRole
from app.core.exceptions import ConflictError, InvalidDataError, NotFoundError
from app.core.security import create_activation_token, generate_unusable_password, hash_password
from app.core.tax_id_validators import is_valid_dni_or_nie, is_valid_nif
from app.models.app_user_model import AppUser
from app.models.shareholder_model import Shareholder
from app.repositories import app_user_repository
from app.services import activation_email_service
from app.schemas.activation_schema import ActivationPersonalData
from app.schemas.app_user_schema import (
    PasswordResetRead,
    ProfileUpdate,
    RepresentativeUpdate,
    UserCreate,
    UserCreatedRead,
    UserDetailRead,
    UserPageRead,
    UserPersonalData,
    UserUpdate,
)


DUPLICATED_EMAIL_MESSAGE = "Ya existe un usuario con ese email"
DUPLICATED_TAX_ID_MESSAGE = "Ya existe un usuario con ese NIF"
MISSING_SHAREHOLDER_MESSAGE = "No tienes ficha de accionista"
USER_NOT_FOUND_MESSAGE = "Usuario no encontrado"
SELF_ADMIN_ROLE_REMOVAL_MESSAGE = "No puede quitarse a sí mismo el rol de administrador"
SELF_DEACTIVATION_MESSAGE = "No puede desactivar su propio usuario"
SELF_DELETION_MESSAGE = "No puede borrar su propio usuario"
LAST_ACTIVE_ADMIN_MESSAGE = "Debe quedar al menos un administrador activo"
INACTIVE_USER_PASSWORD_RESET_MESSAGE = "Active el usuario antes de restablecer su contraseña"
LEGAL_ENTITY_ROLE_MESSAGE = "Una persona jurídica solo puede tener el rol de accionista"
LEGAL_ENTITY_SHAREHOLDER_MESSAGE = "Una persona jurídica debe tener ficha de accionista"
LEGAL_ENTITY_REPRESENTATIVE_MESSAGE = "Una persona jurídica debe tener un representante"
MIN_ACTIVE_ADMINS = 1
EDITABLE_USER_FIELDS = ("role", "person_type", "first_name", "last_name", "email", "tax_id", "phone", "address")

PersonalDataSchema = TypeVar("PersonalDataSchema", bound=UserPersonalData)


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
        raise NotFoundError(USER_NOT_FOUND_MESSAGE)
    return user


def create_user(db: Session, user_data: UserCreate) -> UserCreatedRead:
    apply_person_type_rules(user_data, is_complete=False)
    has_shareholder = user_data.shareholder is not None
    ensure_legal_entity_is_shareholder(user_data, user_data.role, has_shareholder=has_shareholder)
    representative_name = user_data.shareholder.representative_name if has_shareholder else None
    ensure_legal_entity_has_representative(user_data.person_type, representative_name)
    ensure_user_is_unique(db, user_data)
    user = app_user_repository.add(db, build_user(user_data))
    created_user = UserDetailRead.model_validate(user)
    activation_token = create_activation_token(user.id, user.password_hash)
    return UserCreatedRead(
        **created_user.model_dump(),
        activation_token=activation_token,
        activation_email_sent=activation_email_service.send_invitation_email(user, activation_token),
    )


def has_pending_personal_data(user: AppUser) -> bool:
    is_missing_last_name = user.person_type == PersonType.INDIVIDUAL and not user.last_name
    is_missing_contact = user.shareholder is not None and not (user.phone and user.address)
    return user.tax_id is None or is_missing_last_name or is_missing_contact


def complete_personal_data(db: Session, user: AppUser, completion_data: ActivationPersonalData) -> None:
    current_data = {field: getattr(user, field) for field in UserPersonalData.model_fields}
    changes = completion_data.model_dump(exclude_none=True)
    personal_data = validate_merged_values(UserPersonalData, {**current_data, **changes})
    apply_person_type_rules(personal_data)
    ensure_shareholder_has_contact(personal_data, has_shareholder=user.shareholder is not None)
    ensure_tax_id_is_unique(db, personal_data.tax_id, current_user_id=user.id)
    apply_user_changes(user, personal_data)


def update_profile(db: Session, user: AppUser, profile_data: ProfileUpdate) -> AppUser:
    ensure_user_has_shareholder_to_update(user, profile_data)
    personal_data = merge_personal_data(user, profile_data)
    apply_person_type_rules(personal_data)
    has_shareholder = user.shareholder is not None
    ensure_legal_entity_is_shareholder(personal_data, user.role, has_shareholder=has_shareholder)
    representative_name = resolve_representative_name(user, profile_data.shareholder)
    ensure_legal_entity_has_representative(personal_data.person_type, representative_name)
    ensure_shareholder_has_contact(personal_data, has_shareholder=has_shareholder)
    ensure_tax_id_is_unique(db, personal_data.tax_id, current_user_id=user.id)
    apply_profile_changes(user, personal_data, profile_data.shareholder)
    return app_user_repository.save(db, user)


def ensure_user_has_shareholder_to_update(user: AppUser, profile_data: ProfileUpdate) -> None:
    if profile_data.shareholder is not None and user.shareholder is None:
        raise InvalidDataError(MISSING_SHAREHOLDER_MESSAGE)


def resolve_representative_name(user: AppUser, representative_data: RepresentativeUpdate | None) -> str | None:
    if representative_data is not None and "representative_name" in representative_data.model_fields_set:
        return representative_data.representative_name
    return get_representative_name(user)


def get_representative_name(user: AppUser) -> str | None:
    return user.shareholder.representative_name if user.shareholder is not None else None


def merge_personal_data(user: AppUser, profile_data: ProfileUpdate) -> UserPersonalData:
    current_data = {field: getattr(user, field) for field in UserPersonalData.model_fields}
    changes = profile_data.model_dump(exclude_unset=True, exclude={"shareholder"})
    return validate_merged_values(UserPersonalData, {**current_data, **changes})


def validate_merged_values(schema: type[PersonalDataSchema], merged_values: dict[str, Any]) -> PersonalDataSchema:
    try:
        return schema.model_validate(merged_values)
    except ValidationError:
        raise InvalidDataError() from None


def apply_profile_changes(
    user: AppUser, personal_data: UserPersonalData, representative_data: RepresentativeUpdate | None
) -> None:
    apply_user_changes(user, personal_data)
    if representative_data is None:
        return
    for field, value in representative_data.model_dump(exclude_unset=True).items():
        setattr(user.shareholder, field, value)


def apply_person_type_rules(personal_data: UserPersonalData, is_complete: bool = True) -> None:
    if personal_data.person_type == PersonType.INDIVIDUAL:
        ensure_individual_is_valid(personal_data, is_complete)
    else:
        ensure_legal_entity_is_valid(personal_data, is_complete)


def ensure_individual_is_valid(personal_data: UserPersonalData, is_complete: bool) -> None:
    if is_complete and not personal_data.last_name:
        raise InvalidDataError()
    ensure_tax_id_is_valid(personal_data.tax_id, is_valid_dni_or_nie, is_required=is_complete)


def ensure_legal_entity_is_valid(personal_data: UserPersonalData, is_complete: bool) -> None:
    personal_data.last_name = None
    ensure_tax_id_is_valid(personal_data.tax_id, is_valid_nif, is_required=is_complete)


def ensure_tax_id_is_valid(tax_id: str | None, is_valid: Callable[[str], bool], is_required: bool) -> None:
    if tax_id is None:
        if is_required:
            raise InvalidDataError()
        return
    if not is_valid(tax_id):
        raise InvalidDataError()


def ensure_legal_entity_is_shareholder(personal_data: UserPersonalData, role: UserRole, has_shareholder: bool) -> None:
    if personal_data.person_type != PersonType.LEGAL_ENTITY:
        return
    if role != UserRole.USER:
        raise InvalidDataError(LEGAL_ENTITY_ROLE_MESSAGE)
    if not has_shareholder:
        raise InvalidDataError(LEGAL_ENTITY_SHAREHOLDER_MESSAGE)


def ensure_legal_entity_has_representative(person_type: PersonType, representative_name: str | None) -> None:
    if person_type == PersonType.LEGAL_ENTITY and not (representative_name or "").strip():
        raise InvalidDataError(LEGAL_ENTITY_REPRESENTATIVE_MESSAGE)


def ensure_shareholder_has_contact(personal_data: UserPersonalData, has_shareholder: bool) -> None:
    if has_shareholder and not (personal_data.phone and personal_data.address):
        raise InvalidDataError()


def ensure_user_is_unique(db: Session, user_data: UserCreate, current_user_id: int | None = None) -> None:
    ensure_email_is_unique(db, user_data.email, current_user_id)
    ensure_tax_id_is_unique(db, user_data.tax_id, current_user_id)


def ensure_email_is_unique(db: Session, email: str, current_user_id: int | None = None) -> None:
    if is_taken_by_another_user(app_user_repository.find_by_email(db, email), current_user_id):
        raise ConflictError(DUPLICATED_EMAIL_MESSAGE)


def ensure_tax_id_is_unique(db: Session, tax_id: str | None, current_user_id: int | None = None) -> None:
    if tax_id is None:
        return
    if is_taken_by_another_user(app_user_repository.find_by_tax_id(db, tax_id), current_user_id):
        raise ConflictError(DUPLICATED_TAX_ID_MESSAGE)


def is_taken_by_another_user(found_user: AppUser | None, current_user_id: int | None) -> bool:
    return found_user is not None and found_user.id != current_user_id


def build_user(user_data: UserCreate) -> AppUser:
    user = AppUser(
        **user_data.model_dump(exclude={"shareholder"}),
        password_hash=hash_password(generate_unusable_password()),
    )
    if user_data.shareholder is not None:
        user.shareholder = Shareholder(**user_data.shareholder.model_dump())
    return user


def update_user(db: Session, user_id: int, changes: UserUpdate, current_user: AppUser) -> AppUser:
    user = get_user(db, user_id)
    user_data = merge_user_changes(user, changes)
    if user.role == UserRole.ADMIN and user_data.role != UserRole.ADMIN:
        protect_admin_access(db, user, current_user, SELF_ADMIN_ROLE_REMOVAL_MESSAGE)
    is_complete = not has_pending_personal_data(user)
    apply_person_type_rules(user_data, is_complete=is_complete)
    has_shareholder = user.shareholder is not None
    ensure_legal_entity_is_shareholder(user_data, user_data.role, has_shareholder=has_shareholder)
    ensure_legal_entity_has_representative(user_data.person_type, get_representative_name(user))
    ensure_shareholder_has_contact(user_data, has_shareholder=has_shareholder and is_complete)
    ensure_user_is_unique(db, user_data, current_user_id=user.id)
    apply_user_changes(user, user_data)
    return app_user_repository.save(db, user)


def merge_user_changes(user: AppUser, changes: UserUpdate) -> UserCreate:
    user_values = {field: getattr(user, field) for field in EDITABLE_USER_FIELDS}
    user_values.update(changes.model_dump(exclude_unset=True))
    return validate_merged_values(UserCreate, user_values)


def apply_user_changes(user: AppUser, user_data: UserPersonalData) -> None:
    for field, value in user_data.model_dump(exclude={"shareholder"}).items():
        setattr(user, field, value)


def update_user_status(db: Session, user_id: int, is_active: bool, current_user: AppUser) -> AppUser:
    user = get_user(db, user_id)
    if not is_active:
        protect_admin_access(db, user, current_user, SELF_DEACTIVATION_MESSAGE)
    user.is_active = is_active
    return app_user_repository.save(db, user)


def reset_user_password(db: Session, user_id: int) -> PasswordResetRead:
    user = get_user(db, user_id)
    if not user.is_active:
        raise ConflictError(INACTIVE_USER_PASSWORD_RESET_MESSAGE)
    user.password_hash = hash_password(generate_unusable_password())
    app_user_repository.save(db, user)
    activation_token = create_activation_token(user.id, user.password_hash)
    return PasswordResetRead(
        activation_token=activation_token,
        activation_email_sent=activation_email_service.send_password_reset_email(user, activation_token),
    )


def delete_user(db: Session, user_id: int, current_user: AppUser) -> None:
    user = get_user(db, user_id)
    protect_admin_access(db, user, current_user, SELF_DELETION_MESSAGE)
    app_user_repository.delete(db, user)


def protect_admin_access(db: Session, user: AppUser, current_user: AppUser, self_action_message: str) -> None:
    if user.id == current_user.id:
        raise ConflictError(self_action_message)
    if is_active_admin(user) and app_user_repository.count_active_admins(db) <= MIN_ACTIVE_ADMINS:
        raise ConflictError(LAST_ACTIVE_ADMIN_MESSAGE)


def is_active_admin(user: AppUser) -> bool:
    return user.role == UserRole.ADMIN and user.is_active
