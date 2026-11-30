import { Alert, Container, LinearProgress } from '@mui/material'
import PersonOffOutlined from '@mui/icons-material/PersonOffOutlined'
import BackButton from '../BackButton/BackButton'
import EmptyState from '../EmptyState/EmptyState'
import { USERS_ROUTE, USER_PAGE_SX } from '../../pages/users/userConfig'

const NOT_FOUND_STATUSES = [404, 422]

function UserLoadFeedback({ isLoading, errorStatus }) {
  if (isLoading) {
    return (
      <Container maxWidth="md" sx={USER_PAGE_SX}>
        <LinearProgress />
      </Container>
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
    <Container maxWidth="md" sx={USER_PAGE_SX}>
      <BackButton to={USERS_ROUTE} label="Volver al listado" />
      <Alert severity="error">
        No se ha podido cargar el usuario. Inténtelo de nuevo más tarde.
      </Alert>
    </Container>
  )
}

export default UserLoadFeedback
