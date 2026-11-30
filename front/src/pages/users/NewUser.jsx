import { useState } from 'react'
import { Container, Typography } from '@mui/material'
import ActivationLinkDialog from '../../components/ActivationLinkDialog/ActivationLinkDialog'
import UserForm from '../../components/UserForm/UserForm'
import { EMPTY_USER_FORM } from '../../components/UserForm/userFormData'
import { createUser } from '../../services/userService'

function NewUser() {
  const [createdUser, setCreatedUser] = useState(null)
  const [savedUsersCount, setSavedUsersCount] = useState(0)

  const saveUser = async (userData) => {
    setCreatedUser(await createUser(userData))
    setSavedUsersCount((currentCount) => currentCount + 1)
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography variant="h1" sx={{ mb: { xs: 3, md: 4 } }}>
        Nuevo usuario
      </Typography>
      <UserForm key={savedUsersCount} initialForm={EMPTY_USER_FORM} submitLabel="Crear usuario" onSubmit={saveUser} />
      {createdUser && <ActivationLinkDialog user={createdUser} onClose={() => setCreatedUser(null)} />}
    </Container>
  )
}

export default NewUser
