import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'
import { useState } from 'react'
import { PAGE_KEYS } from '../../pageKeys'
import { updatePageContent } from '../../services/pageContentService'

const DIALOG_TITLE_ID = 'audit-firm-dialog-title'
const REQUIRED_AUDIT_FIRM_MESSAGE = 'Introduzca el nombre de la firma auditora'

function AuditFirmDialog({ auditFirm, onSaved, onClose }) {
  const [firmName, setFirmName] = useState(auditFirm.body)
  const [fieldError, setFieldError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedFirmName = firmName.trim()
    setSubmitError('')
    if (!trimmedFirmName) {
      setFieldError(REQUIRED_AUDIT_FIRM_MESSAGE)
      return
    }
    setFieldError('')
    if (trimmedFirmName === auditFirm.body) {
      onClose()
      return
    }

    setIsSubmitting(true)
    try {
      const savedAuditFirm = await updatePageContent(PAGE_KEYS.AUDIT_FIRM, { body: trimmedFirmName })
      onSaved(savedAuditFirm)
    } catch (error) {
      setSubmitError(error.message)
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID} fullWidth maxWidth="sm">
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogTitle id={DIALOG_TITLE_ID}>Editar la firma auditora</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5, pt: 1 }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}
          <TextField
            id="audit-firm-name"
            label={auditFirm.title}
            required
            value={firmName}
            onChange={(event) => setFirmName(event.target.value)}
            error={Boolean(fieldError)}
            helperText={fieldError}
            disabled={isSubmitting}
            fullWidth
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            Guardar cambios
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export default AuditFirmDialog
