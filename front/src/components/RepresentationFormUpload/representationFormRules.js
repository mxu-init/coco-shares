import { MANAGEMENT_ROLES, SHAREHOLDER_ROLE } from '../../userRoles'

export const canSendRepresentationForm = (user) => user?.role === SHAREHOLDER_ROLE && Boolean(user?.shareholder)

export const canViewReceivedRepresentationForms = (user) => MANAGEMENT_ROLES.includes(user?.role)
