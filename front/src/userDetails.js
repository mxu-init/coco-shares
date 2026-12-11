import { INDIVIDUAL } from './personTypes'

const ROLE_LABELS = {
  user: 'Accionista',
  manager: 'Manager',
  admin: 'Administrador',
}

export const getFullName = (user) => [user.first_name, user.last_name].filter(Boolean).join(' ')

export const getInitials = (user) =>
  [user.first_name, user.last_name]
    .filter(Boolean)
    .map((namePart) => namePart.charAt(0).toUpperCase())
    .join('')

export const PENDING_PERSONAL_DATA_LABEL = 'Pendiente de que complete sus datos'

export const hasPendingPersonalData = (user) => {
  const isMissingLastName = user.person_type === INDIVIDUAL && !user.last_name
  const isMissingContact = Boolean(user.shareholder) && !(user.phone && user.address)
  return user.tax_id === null || isMissingLastName || isMissingContact
}

export const getRoleLabel = (role) => ROLE_LABELS[role] ?? ''
