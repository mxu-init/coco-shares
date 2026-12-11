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
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { createAuditReport, updateAuditReport } from '../../services/auditReportService'
import PdfFilePicker from '../PdfFilePicker/PdfFilePicker'
import UploadProgress from '../UploadProgress/UploadProgress'
import {
  buildAuditReportPayload,
  EMPTY_AUDIT_REPORT_FORM,
  pickAuditReportChanges,
  toAuditReportFormValues,
  validateAuditReportForm,
} from './auditReportFormValidation'

const DIALOG_TITLE_ID = 'audit-report-dialog-title'
const KEEP_CURRENT_FILE_TEXT = 'Si no selecciona otro archivo, se mantiene el PDF actual.'

const AUDIT_REPORT_TEXT_FIELDS = [
  { name: 'fiscal_year', label: 'Ejercicio', inputMode: 'numeric' },
  { name: 'auditor_name', label: 'Auditor que firma el informe' },
]

function AuditReportDialog({ auditReport, onSaved, onClose }) {
  const [formValues, setFormValues] = useState(
    auditReport ? toAuditReportFormValues(auditReport) : EMPTY_AUDIT_REPORT_FORM,
  )
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [uploadPercentage, setUploadPercentage] = useState(null)
  const isSubmitting = uploadPercentage !== null
  const isNewReport = !auditReport

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((currentValues) => ({ ...currentValues, [name]: value }))
  }

  const handleFileChange = (file) => {
    setFormValues((currentValues) => ({ ...currentValues, file }))
  }

  const saveAuditReport = (payload) => {
    if (isNewReport) return createAuditReport(payload, setUploadPercentage)
    return updateAuditReport(auditReport.id, pickAuditReportChanges(payload, auditReport), setUploadPercentage)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateAuditReportForm(formValues, {
      isFileRequired: isNewReport,
      currentYear: new Date().getFullYear(),
    })
    setFieldErrors(validationErrors)
    setSubmitError('')
    if (Object.keys(validationErrors).length > 0) return

    const payload = buildAuditReportPayload(formValues)
    const hasChanges = isNewReport || Object.keys(pickAuditReportChanges(payload, auditReport)).length > 0
    if (!hasChanges) {
      onClose()
      return
    }

    setUploadPercentage(0)
    let isSaved = false
    try {
      await saveAuditReport(payload)
      isSaved = true
    } catch (error) {
      setSubmitError(error.message)
    }
    setUploadPercentage(null)
    if (isSaved) onSaved()
  }

  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID} fullWidth maxWidth="sm">
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogTitle id={DIALOG_TITLE_ID}>{isNewReport ? 'Añadir informe' : 'Editar informe'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5, [`.${dialogTitleClasses.root} + &`]: { pt: 1 } }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}
          {AUDIT_REPORT_TEXT_FIELDS.map(({ name, label, inputMode }) => (
            <TextField
              key={name}
              id={`audit-report-${name}`}
              name={name}
              label={label}
              required
              value={formValues[name]}
              onChange={handleChange}
              error={Boolean(fieldErrors[name])}
              helperText={fieldErrors[name]}
              disabled={isSubmitting}
              slotProps={inputMode ? { htmlInput: { inputMode } } : undefined}
              fullWidth
            />
          ))}
          {fieldErrors.file && <Alert severity="error">{fieldErrors.file}</Alert>}
          {!isNewReport && (
            <Typography variant="body2" color="text.secondary">
              {KEEP_CURRENT_FILE_TEXT}
            </Typography>
          )}
          <PdfFilePicker
            file={formValues.file}
            isDisabled={isSubmitting}
            onFileSelected={handleFileChange}
            onRemove={() => handleFileChange(null)}
          />
          {isSubmitting && <UploadProgress percentage={uploadPercentage} />}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isNewReport ? 'Añadir informe' : 'Guardar cambios'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export default AuditReportDialog
