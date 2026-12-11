import { useNavigate, useParams } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import UserForm from '../../components/UserForm/UserForm'
import UserLoadFeedback from '../../components/UserLoadFeedback/UserLoadFeedback'
import { PERSONAL_DATA_MODES, buildUserForm } from '../../components/UserForm/userFormData'
import { useUser } from '../../hooks/useUser'
import { updateUser } from '../../services/userService'
import { hasPendingPersonalData } from '../../userDetails'
import { USER_PAGE_SX, getUserPath } from './userConfig'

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
    <Box sx={USER_PAGE_SX}>
      <BackButton to={userPath} label="Volver al usuario" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Editar usuario
      </Typography>
      <UserForm
        initialForm={buildUserForm(user)}
        submitLabel="Guardar cambios"
        cancelPath={userPath}
        onSubmit={saveUser}
        includesShareholder={false}
        canBeLegalEntity={Boolean(user.shareholder?.representative_name)}
        personalDataMode={hasPendingPersonalData(user) ? PERSONAL_DATA_MODES.OPTIONAL : PERSONAL_DATA_MODES.REQUIRED}
      />
    </Box>
  )
}

export default EditUser
