import CloseOutlined from '@mui/icons-material/CloseOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { Box, Button, IconButton, Stack, Typography } from '@mui/material'
import { useRef } from 'react'
import { FILE_RESTRICTIONS_TEXT, formatFileSize } from '../DocumentUpload/documentUploadValidation'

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

function PdfFilePicker({ file, isDisabled, onFileSelected, onRemove }) {
  if (file) return <SelectedFile file={file} isDisabled={isDisabled} onRemove={onRemove} />
  return <FileDropZone isDisabled={isDisabled} onFileSelected={onFileSelected} />
}

export default PdfFilePicker
