import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { useState } from 'react'
import { deleteAuditReport } from '../../services/auditReportService'

const DIALOG_TITLE_ID = 'delete-audit-report-title'

function DeleteAuditReportDialog({ auditReport, onDeleted, onClose }) {
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    setDeleteError('')
    try {
      await deleteAuditReport(auditReport.id)
      onDeleted()
    } catch (error) {
      setDeleteError(error.message)
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID}>
      <DialogTitle id={DIALOG_TITLE_ID}>¿Eliminar el informe del ejercicio {auditReport.fiscal_year}?</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <DialogContentText>
          Se borrará también su PDF y dejará de estar disponible para los accionistas. Esta acción no se puede
          deshacer.
        </DialogContentText>
        {deleteError && <Alert severity="error">{deleteError}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isDeleting}>
          Cancelar
        </Button>
        <Button color="error" variant="contained" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? 'Eliminando…' : 'Eliminar'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeleteAuditReportDialog
