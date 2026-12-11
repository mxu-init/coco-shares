import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import DocumentUpload from '../DocumentUpload/DocumentUpload'

const DIALOG_TITLE_ID = 'document-upload-dialog-title'

function DocumentUploadDialog({ meeting, onDocumentUploaded, onClose }) {
  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID} fullWidth maxWidth="sm">
      <DialogTitle id={DIALOG_TITLE_ID}>Subir documento</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <DialogContentText>{meeting.title}</DialogContentText>
        <DocumentUpload meetingId={meeting.id} onDocumentUploaded={onDocumentUploaded} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  )
}

export default DocumentUploadDialog
