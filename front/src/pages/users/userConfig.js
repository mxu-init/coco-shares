import { MANAGEMENT_ROUTE } from '../../appRoutes'

export const USERS_ROUTE = `${MANAGEMENT_ROUTE}/users`

export const NEW_USER_PATH = `${USERS_ROUTE}/new`

export const USER_PAGE_SX = { width: '100%', maxWidth: 'md' }

export const getUserPath = (userId) => `${USERS_ROUTE}/${userId}`

export const getEditUserPath = (userId) => `${getUserPath(userId)}/edit`

export const ROLE_LABELS = {
  admin: 'Administrador',
  manager: 'Manager',
  user: 'Usuario',
}

export const formatDate = (isoDate) =>
  isoDate ? new Date(isoDate).toLocaleDateString('es-ES') : ''