import { MANAGEMENT_ROLES } from '../../userRoles'

export const canSendRepresentationForm = (user) => Boolean(user?.shareholder)

export const canViewReceivedRepresentationForms = (user) => MANAGEMENT_ROLES.includes(user?.role)
