import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import ActivationLinkDialog from '../../components/ActivationLinkDialog/ActivationLinkDialog'
import UserForm from '../../components/UserForm/UserForm'
import { EMPTY_USER_FORM } from '../../components/UserForm/userFormData'
import { createUser } from '../../services/userService'
import { USERS_ROUTE, USER_PAGE_SX } from './userConfig'

function NewUser() {
  const [createdUser, setCreatedUser] = useState(null)
  const [savedUsersCount, setSavedUsersCount] = useState(0)

  const saveUser = async (userData) => {
    setCreatedUser(await createUser(userData))
    setSavedUsersCount((currentCount) => currentCount + 1)
  }

  return (
    <Box sx={USER_PAGE_SX}>
      <BackButton to={USERS_ROUTE} label="Volver al listado" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Nuevo usuario
      </Typography>
      <UserForm key={savedUsersCount} initialForm={EMPTY_USER_FORM} submitLabel="Crear usuario" onSubmit={saveUser} />
      {createdUser && <ActivationLinkDialog user={createdUser} onClose={() => setCreatedUser(null)} />}
    </Box>
  )
}

export default NewUser
