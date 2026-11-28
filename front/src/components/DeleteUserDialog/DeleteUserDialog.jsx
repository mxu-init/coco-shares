import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { getFullName } from '../../pages/users/userConfig'

function DeleteUserDialog({ user, onCancel, onDeactivate, onDelete }) {
  return (
    <Dialog open onClose={onCancel} aria-labelledby="delete-user-title" aria-describedby="delete-user-description">
      <DialogTitle id="delete-user-title">¿Borrar a {getFullName(user)}?</DialogTitle>
      <DialogContent>
        <DialogContentText id="delete-user-description">
          Se borrarán de forma definitiva su cuenta, su ficha de accionista y sus boletines de representación. Esta
          acción no se puede deshacer.
        </DialogContentText>
        {user.is_active && (
          <Alert severity="info" sx={{ mt: 2 }}>
            Le recomendamos desactivarlo: perderá el acceso, pero se conservarán sus datos y podrá reactivarlo más
            adelante.
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onCancel}>Cancelar</Button>
        {user.is_active && (
          <Button variant="outlined" onClick={onDeactivate}>
            Desactivar
          </Button>
        )}
        <Button variant="contained" color="error" onClick={onDelete}>
          Borrar
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeleteUserDialog
