import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

function DeleteMeetingDialog({ meeting, onCancel, onConfirm }) {
  return (
    <Dialog open onClose={onCancel} aria-labelledby="delete-meeting-title" aria-describedby="delete-meeting-description">
      <DialogTitle id="delete-meeting-title">¿Borrar la junta «{meeting.title}»?</DialogTitle>
      <DialogContent>
        <DialogContentText id="delete-meeting-description">
          Se borrarán también sus convocatorias y documentos. Esta acción no se puede deshacer.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button variant="contained" color="error" onClick={onConfirm}>
          Borrar
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeleteMeetingDialog
