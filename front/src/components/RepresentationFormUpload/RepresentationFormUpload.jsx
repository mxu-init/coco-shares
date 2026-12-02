import { Alert, Box, Button, IconButton, Paper, Typography } from '@mui/material'
import CloseOutlined from '@mui/icons-material/CloseOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { useState } from 'react'
import { sendRepresentationForm } from '../../services/representationFormService'
import {
  FILE_RESTRICTIONS_TEXT,
  formatFileSize,
  validateFile,
} from '../DocumentUpload/documentUploadValidation'

const SENT_TITLE = 'Su boletín se ha enviado'
const SENT_MESSAGE = 'Se ha remitido por correo electrónico a la sociedad.'
const DEFAULT_SUBMIT_LABEL = 'Enviar boletín'

function SelectedFile({ file, isSending, onRemove }) {
  return (
    <Paper variant="outlined" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5 }}>
      <PictureAsPdfOutlined color="primary" aria-hidden="true" />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{file.name}</Typography>
        <Typography variant="body2" color="text.secondary">
          {`PDF · ${formatFileSize(file.size)}`}
        </Typography>
      </Box>
      <IconButton aria-label="Quitar archivo" onClick={onRemove} disabled={isSending}>
        <CloseOutlined />
      </IconButton>
    </Paper>
  )
}

function FilePicker({ onFileChange }) {
  return (
    <Button component="label" variant="outlined" startIcon={<UploadFileOutlined />} sx={{ justifySelf: 'start' }}>
      Seleccionar PDF
      <input hidden type="file" accept="application/pdf,.pdf" onChange={onFileChange} />
    </Button>
  )
}

function RepresentationFormUpload({ meetingId, submitLabel = DEFAULT_SUBMIT_LABEL, onSent, onSendFailed }) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isSent, setIsSent] = useState(false)

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const validationError = validateFile(file)
    setSubmitError('')
    setFileError(validationError)
    setSelectedFile(validationError ? null : file)
  }

  const handleRemoveFile = () => {
    setSelectedFile(null)
    setSubmitError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!selectedFile) return
    setIsSending(true)
    setSubmitError('')
    try {
      const representationForm = await sendRepresentationForm(meetingId, selectedFile)
      setIsSent(true)
      onSent?.(representationForm)
    } catch (error) {
      setSubmitError(error.message)
      onSendFailed?.()
    } finally {
      setIsSending(false)
    }
  }

  if (isSent) {
    return (
      <Alert severity="success">
        <strong>{SENT_TITLE}</strong>. {SENT_MESSAGE}
      </Alert>
    )
  }

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      aria-label="Enviar boletín de representación"
      sx={{ display: 'grid', gap: 2 }}
    >
      <Typography variant="body2" color="text.secondary">
        {FILE_RESTRICTIONS_TEXT}
      </Typography>
      {selectedFile ? (
        <SelectedFile file={selectedFile} isSending={isSending} onRemove={handleRemoveFile} />
      ) : (
        <FilePicker onFileChange={handleFileChange} />
      )}
      {fileError && <Alert severity="error">{fileError}</Alert>}
      {submitError && <Alert severity="error">{submitError}</Alert>}
      <Button type="submit" variant="contained" disabled={!selectedFile || isSending} sx={{ justifySelf: 'start' }}>
        {isSending ? 'Enviando…' : submitLabel}
      </Button>
    </Box>
  )
}

export default RepresentationFormUpload
