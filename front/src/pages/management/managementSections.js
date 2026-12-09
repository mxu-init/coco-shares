import EditNoteOutlined from '@mui/icons-material/EditNoteOutlined'
import EventOutlined from '@mui/icons-material/EventOutlined'
import GroupOutlined from '@mui/icons-material/GroupOutlined'
import { ADMIN_ROLES, MANAGEMENT_ROLES } from '../../userRoles'
import { MANAGEMENT_ROUTE } from '../../appRoutes'
import { USERS_ROUTE } from '../users/userConfig'

export const MEETINGS_MANAGEMENT_PATH = `${MANAGEMENT_ROUTE}/meetings`
export const TEXTS_MANAGEMENT_PATH = `${MANAGEMENT_ROUTE}/texts`

const MANAGEMENT_SECTIONS = [
  { label: 'Juntas', path: MEETINGS_MANAGEMENT_PATH, icon: EventOutlined, allowedRoles: MANAGEMENT_ROLES },
  { label: 'Textos editables', path: TEXTS_MANAGEMENT_PATH, icon: EditNoteOutlined, allowedRoles: MANAGEMENT_ROLES },
  { label: 'Usuarios', path: USERS_ROUTE, icon: GroupOutlined, allowedRoles: ADMIN_ROLES },
]

export const getManagementSections = (role) =>
  MANAGEMENT_SECTIONS.filter((section) => section.allowedRoles.includes(role))
