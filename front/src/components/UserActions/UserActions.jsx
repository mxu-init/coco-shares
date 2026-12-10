import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, Button, Stack, Tooltip } from '@mui/material'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import HowToRegOutlined from '@mui/icons-material/HowToRegOutlined'
import LockResetOutlined from '@mui/icons-material/LockResetOutlined'
import PersonOffOutlined from '@mui/icons-material/PersonOffOutlined'
import ActivationLinkDialog from '../ActivationLinkDialog/ActivationLinkDialog'
import DeleteUserDialog from '../DeleteUserDialog/DeleteUserDialog'
import ResetPasswordDialog from '../ResetPasswordDialog/ResetPasswordDialog'
import { deleteUser, resetUserPassword, updateUserStatus } from '../../services/userService'

const PASSWORD_RESET_TITLE = 'Contraseña restablecida'
const buildResetEmailFailedWarning = (email) =>
  `No se ha podido enviar el correo a ${email}. Copie el enlace y compártalo con el usuario.`

const INACTIVE_USER_RESET_HINT = 'Active el usuario para poder restablecer su contraseña'

function UserActions({ user, editPath, onUserChange, onUserDeleted }) {
  const [errorMessage, setErrorMessage] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [isWorking, setIsWorking] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false)
  const [userWithActivationLink, setUserWithActivationLink] = useState(null)

  const runAction = async (action) => {
    setIsDeleteDialogOpen(false)
    setIsResetDialogOpen(false)
    setErrorMessage(null)
    setSuccessMessage(null)
    setIsWorking(true)
    try {
      await action()
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsWorking(false)
    }
  }

  const changeStatus = (isActive) => runAction(async () => onUserChange(await updateUserStatus(user.id, isActive)))

  const resetPassword = () =>
    runAction(async () => {
      const { activation_token, activation_email_sent } = await resetUserPassword(user.id)
      if (activation_email_sent) {
        setSuccessMessage(`Se ha enviado a ${user.email} un enlace para elegir una nueva contraseña.`)
        return
      }
      setUserWithActivationLink({ ...user, activation_token })
    })

  const removeUser = () =>
    runAction(async () => {
      await deleteUser(user.id)
      onUserDeleted()
    })

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
        <Button component={RouterLink} to={editPath} variant="contained" startIcon={<EditOutlined />}>
          Editar
        </Button>
        {user.is_active ? (
          <Button variant="outlined" startIcon={<PersonOffOutlined />} disabled={isWorking} onClick={() => changeStatus(false)}>
            Desactivar
          </Button>
        ) : (
          <Button variant="outlined" startIcon={<HowToRegOutlined />} disabled={isWorking} onClick={() => changeStatus(true)}>
            Activar
          </Button>
        )}
        <Tooltip title={user.is_active ? '' : INACTIVE_USER_RESET_HINT}>
          <Box component="span" sx={{ display: 'inline-flex', '& > .MuiButton-root': { flexGrow: 1 } }}>
            <Button
              variant="outlined"
              startIcon={<LockResetOutlined />}
              disabled={isWorking || !user.is_active}
              onClick={() => setIsResetDialogOpen(true)}
            >
              Restablecer contraseña
            </Button>
          </Box>
        </Tooltip>
        <Button
          variant="outlined"
          color="error"
          startIcon={<DeleteOutlined />}
          disabled={isWorking}
          onClick={() => setIsDeleteDialogOpen(true)}
        >
          Borrar
        </Button>
      </Stack>
      {successMessage && (
        <Alert severity="success" sx={{ mt: 2 }}>
          {successMessage}
        </Alert>
      )}
      {errorMessage && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {errorMessage}
        </Alert>
      )}
      {isDeleteDialogOpen && (
        <DeleteUserDialog
          user={user}
          onCancel={() => setIsDeleteDialogOpen(false)}
          onDeactivate={() => changeStatus(false)}
          onDelete={removeUser}
        />
      )}
      {isResetDialogOpen && (
        <ResetPasswordDialog user={user} onCancel={() => setIsResetDialogOpen(false)} onConfirm={resetPassword} />
      )}
      {userWithActivationLink && (
        <ActivationLinkDialog
          user={userWithActivationLink}
          title={PASSWORD_RESET_TITLE}
          warning={buildResetEmailFailedWarning(userWithActivationLink.email)}
          onClose={() => setUserWithActivationLink(null)}
        />
      )}
    </Box>
  )
}

export default UserActions
