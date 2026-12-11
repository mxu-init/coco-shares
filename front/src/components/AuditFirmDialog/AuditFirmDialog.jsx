import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  dialogTitleClasses,
  TextField,
} from '@mui/material'
import { useState } from 'react'
import { PAGE_KEYS } from '../../pageKeys'
import { updatePageContent } from '../../services/pageContentService'

const DIALOG_TITLE_ID = 'audit-firm-dialog-title'
const REQUIRED_TEXT_MESSAGE = 'Introduzca el texto'
const TEXT_MIN_ROWS = 3
const BOLD_HINT = 'Para poner algo en negrita, escríbalo entre dos asteriscos: **AMS Asociados**'

function AuditFirmDialog({ auditFirm, onSaved, onClose }) {
  const [text, setText] = useState(auditFirm.body)
  const [fieldError, setFieldError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    const trimmedText = text.trim()
    setSubmitError('')
    if (!trimmedText) {
      setFieldError(REQUIRED_TEXT_MESSAGE)
      return
    }
    setFieldError('')
    if (trimmedText === auditFirm.body) {
      onClose()
      return
    }

    setIsSubmitting(true)
    try {
      const savedAuditFirm = await updatePageContent(PAGE_KEYS.AUDIT_FIRM, { body: trimmedText })
      onSaved(savedAuditFirm)
    } catch (error) {
      setSubmitError(error.message)
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID} fullWidth maxWidth="sm">
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogTitle id={DIALOG_TITLE_ID}>Editar «{auditFirm.title}»</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5, [`.${dialogTitleClasses.root} + &`]: { pt: 1 } }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}
          <TextField
            id="audit-firm-text"
            label="Texto"
            required
            multiline
            minRows={TEXT_MIN_ROWS}
            value={text}
            onChange={(event) => setText(event.target.value)}
            error={Boolean(fieldError)}
            helperText={fieldError || BOLD_HINT}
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
