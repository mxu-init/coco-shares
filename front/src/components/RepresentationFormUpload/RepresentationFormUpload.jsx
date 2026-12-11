import { Alert, Box, Button, IconButton, Stack, Typography } from '@mui/material'
import CloseOutlined from '@mui/icons-material/CloseOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import SendOutlined from '@mui/icons-material/SendOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { useState } from 'react'
import { sendRepresentationForm } from '../../services/representationFormService'
import {
  FILE_RESTRICTIONS_HINT,
  formatFileSize,
  validateFile,
} from '../DocumentUpload/documentUploadValidation'

const DEFAULT_SUBMIT_LABEL = 'Enviar boletín'
const ICON_BOX_SIZE = 48
const PDF_ACCEPT = 'application/pdf,.pdf'

const iconBoxSx = {
  display: 'grid',
  placeItems: 'center',
  flex: 'none',
  width: ICON_BOX_SIZE,
  height: ICON_BOX_SIZE,
  borderRadius: 1,
  bgcolor: 'primary.light',
  color: 'primary.main',
}

function SelectedFile({ file, isSending, onRemove }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center', p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}
    >
      <Box aria-hidden="true" sx={iconBoxSx}>
        <PictureAsPdfOutlined />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>
          {file.name}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {`PDF · ${formatFileSize(file.size)}`}
        </Typography>
      </Box>
      <IconButton aria-label="Quitar archivo" onClick={onRemove} disabled={isSending}>
        <CloseOutlined />
      </IconButton>
    </Stack>
  )
}

function FilePicker({ onFileSelected }) {
  const [isDragging, setIsDragging] = useState(false)

  const handleInputChange = (event) => {
    onFileSelected(event.target.files?.[0])
    event.target.value = ''
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    setIsDragging(true)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    onFileSelected(event.dataTransfer.files?.[0])
  }

  return (
    <Stack
      spacing={1}
      role="group"
      aria-label="Zona para soltar el boletín"
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      sx={{
        alignItems: 'center',
        p: 3,
        border: '1px dashed',
        borderColor: isDragging ? 'primary.main' : 'grey.300',
        bgcolor: isDragging ? 'primary.light' : 'transparent',
        borderRadius: 1,
        textAlign: 'center',
      }}
    >
      <Box aria-hidden="true" sx={iconBoxSx}>
        <UploadFileOutlined />
      </Box>
      <Typography variant="subtitle2">Suba su boletín firmado</Typography>
      <Typography variant="body2" color="text.secondary">
        {`Arrástrelo aquí o selecciónelo. ${FILE_RESTRICTIONS_HINT}`}
      </Typography>
      <Button component="label" variant="outlined" size="small">
        Seleccionar PDF
        <input hidden type="file" accept={PDF_ACCEPT} onChange={handleInputChange} />
      </Button>
    </Stack>
  )
}

function RepresentationFormUpload({ meetingId, submitLabel = DEFAULT_SUBMIT_LABEL, onFileSelected, onSent, onSendFailed }) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [isSending, setIsSending] = useState(false)

  const changeSelectedFile = (file) => {
    setSelectedFile(file)
    onFileSelected?.(file)
  }

  const handleFileSelected = (file) => {
    if (!file) return
    const validationError = validateFile(file)
    setSubmitError('')
    setFileError(validationError)
    changeSelectedFile(validationError ? null : file)
  }

  const handleRemoveFile = () => {
    changeSelectedFile(null)
    setSubmitError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!selectedFile) return
    setIsSending(true)
    setSubmitError('')
    let representationForm = null
    try {
      representationForm = await sendRepresentationForm(meetingId, selectedFile)
    } catch (error) {
      setSubmitError(error.message)
    }
    setIsSending(false)
    if (representationForm) {
      onSent?.(representationForm)
    } else {
      onSendFailed?.()
    }
  }

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      aria-label="Enviar boletín de representación"
      sx={{ display: 'grid', gap: 2 }}
    >
      {selectedFile ? (
        <SelectedFile file={selectedFile} isSending={isSending} onRemove={handleRemoveFile} />
      ) : (
        <FilePicker onFileSelected={handleFileSelected} />
      )}
      {fileError && <Alert severity="error">{fileError}</Alert>}
      {submitError && <Alert severity="error">{submitError}</Alert>}
      <Button
        type="submit"
        variant="contained"
        color={selectedFile ? 'secondary' : 'primary'}
        fullWidth
        disabled={!selectedFile || isSending}
        startIcon={selectedFile && <SendOutlined />}
      >
        {isSending ? 'Enviando…' : submitLabel}
      </Button>
      {!selectedFile && (
        <Typography variant="caption" color="text.secondary">
          Seleccione un PDF para poder enviarlo.
        </Typography>
      )}
    </Box>
  )
}

export default RepresentationFormUpload
