import { Alert, Box, LinearProgress } from '@mui/material'
import PersonOffOutlined from '@mui/icons-material/PersonOffOutlined'
import BackButton from '../BackButton/BackButton'
import EmptyState from '../EmptyState/EmptyState'
import { USERS_ROUTE, USER_PAGE_SX } from '../../pages/users/userConfig'

const NOT_FOUND_STATUSES = [404, 422]

function UserLoadFeedback({ isLoading, errorStatus }) {
  if (isLoading) {
    return (
      <Box sx={USER_PAGE_SX}>
        <LinearProgress />
      </Box>
    )
  }

  if (NOT_FOUND_STATUSES.includes(errorStatus)) {
    return (
      <EmptyState
        icon={PersonOffOutlined}
        title="Usuario no encontrado"
        description="El usuario que buscas no existe o ya no está disponible."
        actionLabel="Volver al listado"
        actionPath={USERS_ROUTE}
      />
    )
  }

  return (
    <Box sx={USER_PAGE_SX}>
      <BackButton to={USERS_ROUTE} label="Volver al listado" />
      <Alert severity="error">
        No se ha podido cargar el usuario. Inténtelo de nuevo más tarde.
      </Alert>
    </Box>
  )
}

export default UserLoadFeedback
