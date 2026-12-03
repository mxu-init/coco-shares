import { MANAGEMENT_ROLES } from '../../userRoles'

const SHAREHOLDER_ROLE = 'user'

export const canSendRepresentationForm = (user) => user?.role === SHAREHOLDER_ROLE && Boolean(user?.shareholder)

export const canViewReceivedRepresentationForms = (user) => MANAGEMENT_ROLES.includes(user?.role)
