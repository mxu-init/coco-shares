import { useNavigate, useParams } from 'react-router-dom'
import { Container, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import UserForm from '../../components/UserForm/UserForm'
import UserLoadFeedback from '../../components/UserLoadFeedback/UserLoadFeedback'
import { buildUserForm } from '../../components/UserForm/userFormData'
import { useUser } from '../../hooks/useUser'
import { updateUser } from '../../services/userService'
import { getUserPath } from './userConfig'

function EditUser() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user, errorStatus, isLoading } = useUser(userId)

  if (isLoading || errorStatus !== null) {
    return <UserLoadFeedback isLoading={isLoading} errorStatus={errorStatus} />
  }

  const userPath = getUserPath(user.id)

  const saveUser = async (userData) => {
    await updateUser(user.id, userData)
    navigate(userPath)
  }

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 6 } }}>
      <BackButton to={userPath} label="Volver al usuario" />
      <Typography variant="h1" sx={{ mb: { xs: 3, md: 4 } }}>
        Editar usuario
      </Typography>
      <UserForm
        initialForm={buildUserForm(user)}
        submitLabel="Guardar cambios"
        onSubmit={saveUser}
        isShareholderLocked={Boolean(user.shareholder)}
      />
    </Container>
  )
}

export default EditUser
