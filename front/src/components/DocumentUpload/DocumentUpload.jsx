import CloseOutlined from '@mui/icons-material/CloseOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import {
  Alert,
  Box,
  Button,
  Card,
  IconButton,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useRef, useState } from 'react'
import { uploadDocument } from '../../services/documentService'
import { FILE_RESTRICTIONS_TEXT, formatFileSize, validateFile, validateTitle } from './documentUploadValidation'

const UPLOAD_SUCCESS_MESSAGE = 'El documento se ha subido correctamente.'
const PDF_ACCEPT = 'application/pdf,.pdf'

function FileDropZone({ isDisabled, onFileSelected }) {
  const fileInputRef = useRef(null)

  const handleInputChange = (event) => {
    onFileSelected(event.target.files[0])
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    if (isDisabled) return
    onFileSelected(event.dataTransfer.files[0])
  }

  return (
    <Stack
      spacing={2}
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
      sx={{
        alignItems: 'center',
        p: 3,
        border: '1px dashed',
        borderColor: 'grey.300',
        borderRadius: 1,
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: 48,
          height: 48,
          borderRadius: 1,
          bgcolor: 'primary.light',
          color: 'primary.main',
        }}
      >
        <UploadFileOutlined />
      </Box>
      <Typography variant="body2" color="text.secondary">
        {FILE_RESTRICTIONS_TEXT}
      </Typography>
      <Button
        variant="outlined"
        disabled={isDisabled}
        onClick={() => fileInputRef.current.click()}
        sx={{ minHeight: 48 }}
      >
        Seleccionar archivo
      </Button>
      <input
        ref={fileInputRef}
        type="file"
        accept={PDF_ACCEPT}
        hidden
        aria-label="Archivo PDF"
        onChange={handleInputChange}
      />
    </Stack>
  )
}

function SelectedFile({ file, isDisabled, onRemove }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center', p: 1.5, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}
    >
      <PictureAsPdfOutlined color="primary" />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" noWrap>
          {file.name}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {formatFileSize(file.size)}
        </Typography>
      </Box>
      <IconButton aria-label="Quitar archivo" disabled={isDisabled} onClick={onRemove} sx={{ width: 48, height: 48 }}>
        <CloseOutlined />
      </IconButton>
    </Stack>
  )
}

function UploadProgress({ percentage }) {
  return (
    <Stack spacing={0.5}>
      <LinearProgress variant="determinate" value={percentage} aria-label="Progreso de la subida" />
      <Typography variant="caption" color="text.secondary">
        Subiendo… {percentage} %
      </Typography>
    </Stack>
  )
}

function DocumentUpload({ meetingId, onDocumentUploaded }) {
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [titleError, setTitleError] = useState('')
  const [fileError, setFileError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [uploadPercentage, setUploadPercentage] = useState(null)
  const isUploading = uploadPercentage !== null

  const handleFileSelected = (selectedFile) => {
    setSuccessMessage('')
    setUploadError('')
    const validationError = validateFile(selectedFile)
    setFileError(validationError)
    setFile(validationError ? null : selectedFile)
  }

  const handleTitleChange = (event) => {
    setTitle(event.target.value)
    setTitleError('')
  }

  const resetForm = () => {
    setTitle('')
    setFile(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const currentTitleError = validateTitle(title)
    const currentFileError = validateFile(file)
    setTitleError(currentTitleError)
    setFileError(currentFileError)
    setUploadError('')
    setSuccessMessage('')
    if (currentTitleError || currentFileError) return

    setUploadPercentage(0)
    try {
      const uploadedDocument = await uploadDocument(meetingId, { title: title.trim(), file }, setUploadPercentage)
      resetForm()
      setSuccessMessage(UPLOAD_SUCCESS_MESSAGE)
      onDocumentUploaded?.(uploadedDocument)
    } catch (error) {
      setUploadError(error.message)
    } finally {
      setUploadPercentage(null)
    }
  }

  return (
    <Card component="section" variant="outlined" sx={{ p: 3 }} aria-labelledby="document-upload-title">
      <Typography id="document-upload-title" variant="h3" sx={{ mb: 2 }}>
        Subir documento
      </Typography>

      <Box component="form" noValidate onSubmit={handleSubmit}>
        <Stack spacing={2.5}>
          {successMessage && <Alert severity="success">{successMessage}</Alert>}
          {uploadError && <Alert severity="error">{uploadError}</Alert>}
          {fileError && <Alert severity="error">{fileError}</Alert>}

          <TextField
            id="document-title"
            label="Título del documento"
            value={title}
            onChange={handleTitleChange}
            error={Boolean(titleError)}
            helperText={titleError}
            disabled={isUploading}
            fullWidth
          />

          {file ? (
            <SelectedFile file={file} isDisabled={isUploading} onRemove={() => setFile(null)} />
          ) : (
            <FileDropZone isDisabled={isUploading} onFileSelected={handleFileSelected} />
          )}

          {isUploading && <UploadProgress percentage={uploadPercentage} />}

          <Button
            type="submit"
            variant="contained"
            color="secondary"
            disabled={isUploading}
            fullWidth
            sx={{ minHeight: 48 }}
          >
            {isUploading ? 'Subiendo…' : 'Subir documento'}
          </Button>
        </Stack>
      </Box>
    </Card>
  )
}

export default DocumentUpload
