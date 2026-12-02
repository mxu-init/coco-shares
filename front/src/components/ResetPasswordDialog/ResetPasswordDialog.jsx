import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import { getFullName } from '../../pages/users/userConfig'

function ResetPasswordDialog({ user, onCancel, onConfirm }) {
  return (
    <Dialog open onClose={onCancel} aria-labelledby="reset-password-title" aria-describedby="reset-password-description">
      <DialogTitle id="reset-password-title">¿Restablecer la contraseña de {getFullName(user)}?</DialogTitle>
      <DialogContent>
        <DialogContentText id="reset-password-description">
          Su contraseña actual dejará de funcionar en este momento y no podrá entrar hasta que elija una nueva con el
          enlace de activación que se generará.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button variant="contained" onClick={onConfirm}>
          Restablecer
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ResetPasswordDialog
