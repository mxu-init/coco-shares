import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'

function DeleteDocumentDialog({ document, onCancel, onDelete }) {
  return (
    <Dialog
      open
      onClose={onCancel}
      aria-labelledby="delete-document-title"
      aria-describedby="delete-document-description"
    >
      <DialogTitle id="delete-document-title">¿Borrar «{document.title}»?</DialogTitle>
      <DialogContent>
        <DialogContentText id="delete-document-description">
          El documento dejará de estar disponible para los accionistas y se borrará el archivo PDF. Esta acción no se
          puede deshacer.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button variant="contained" color="error" onClick={onDelete}>
          Borrar
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeleteDocumentDialog
