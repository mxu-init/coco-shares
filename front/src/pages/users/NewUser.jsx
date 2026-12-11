import { useState } from 'react'
import { Alert, Box, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import ActivationLinkDialog from '../../components/ActivationLinkDialog/ActivationLinkDialog'
import UserForm from '../../components/UserForm/UserForm'
import { EMPTY_USER_FORM, PERSONAL_DATA_MODES } from '../../components/UserForm/userFormData'
import { createUser } from '../../services/userService'
import { USERS_ROUTE, USER_PAGE_SX } from './userConfig'

const INVITATION_HINT =
  'Solo son obligatorios el nombre y el correo. El usuario recibirá un correo con un enlace para completar los datos que falten y elegir su contraseña.'

const buildEmailFailedWarning = (email) =>
  `No se ha podido enviar el correo de activación a ${email}. Copie el enlace y compártalo con el usuario.`

function NewUser() {
  const [createdUser, setCreatedUser] = useState(null)
  const [savedUsersCount, setSavedUsersCount] = useState(0)

  const saveUser = async (userData) => {
    setCreatedUser(await createUser(userData))
    setSavedUsersCount((currentCount) => currentCount + 1)
  }

  const hasEmailFailed = createdUser && !createdUser.activation_email_sent

  return (
    <Box sx={USER_PAGE_SX}>
      <BackButton to={USERS_ROUTE} label="Volver al listado" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Nuevo usuario
      </Typography>
      <Alert severity="info" sx={{ mb: 3 }}>
        {INVITATION_HINT}
      </Alert>
      {createdUser?.activation_email_sent && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {`Usuario creado. Se ha enviado el enlace de activación a ${createdUser.email}.`}
        </Alert>
      )}
      <UserForm
        key={savedUsersCount}
        initialForm={EMPTY_USER_FORM}
        submitLabel="Crear usuario"
        cancelPath={USERS_ROUTE}
        onSubmit={saveUser}
        personalDataMode={PERSONAL_DATA_MODES.OPTIONAL}
      />
      {hasEmailFailed && (
        <ActivationLinkDialog
          user={createdUser}
          warning={buildEmailFailedWarning(createdUser.email)}
          onClose={() => setCreatedUser(null)}
        />
      )}
    </Box>
  )
}

export default NewUser
