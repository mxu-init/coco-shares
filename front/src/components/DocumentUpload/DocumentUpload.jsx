import { Alert, Box, Button, Stack, TextField } from '@mui/material'
import { useState } from 'react'
import { uploadDocument } from '../../services/documentService'
import PdfFilePicker from '../PdfFilePicker/PdfFilePicker'
import UploadProgress from '../UploadProgress/UploadProgress'
import { validateFile, validateTitle } from './documentUploadValidation'

const UPLOAD_SUCCESS_MESSAGE = 'El documento se ha subido correctamente.'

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
    const documentData = { title: title.trim(), file }
    let uploadedDocument = null
    try {
      uploadedDocument = await uploadDocument(meetingId, documentData, setUploadPercentage)
    } catch (error) {
      setUploadError(error.message)
    }
    setUploadPercentage(null)
    if (!uploadedDocument) return
    resetForm()
    setSuccessMessage(UPLOAD_SUCCESS_MESSAGE)
    onDocumentUploaded?.(uploadedDocument)
  }

  return (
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

        <PdfFilePicker
          file={file}
          isDisabled={isUploading}
          onFileSelected={handleFileSelected}
          onRemove={() => setFile(null)}
        />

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
  )
}

export default DocumentUpload
