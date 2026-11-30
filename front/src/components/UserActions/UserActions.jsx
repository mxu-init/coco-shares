import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, Button, Stack } from '@mui/material'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import HowToRegOutlined from '@mui/icons-material/HowToRegOutlined'
import LockResetOutlined from '@mui/icons-material/LockResetOutlined'
import PersonOffOutlined from '@mui/icons-material/PersonOffOutlined'
import ActivationLinkDialog from '../ActivationLinkDialog/ActivationLinkDialog'
import DeleteUserDialog from '../DeleteUserDialog/DeleteUserDialog'
import { deleteUser, resetUserPassword, updateUserStatus } from '../../services/userService'

const PASSWORD_RESET_TITLE = 'Contraseña restablecida'

function UserActions({ user, editPath, onUserChange, onUserDeleted }) {
  const [errorMessage, setErrorMessage] = useState(null)
  const [isWorking, setIsWorking] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [userWithActivationLink, setUserWithActivationLink] = useState(null)

  const runAction = async (action) => {
    setIsDeleteDialogOpen(false)
    setErrorMessage(null)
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
      const { activation_token } = await resetUserPassword(user.id)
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
        <Button variant="outlined" startIcon={<LockResetOutlined />} disabled={isWorking} onClick={resetPassword}>
          Restablecer contraseña
        </Button>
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
      {userWithActivationLink && (
        <ActivationLinkDialog
          user={userWithActivationLink}
          title={PASSWORD_RESET_TITLE}
          onClose={() => setUserWithActivationLink(null)}
        />
      )}
    </Box>
  )
}

export default UserActions
