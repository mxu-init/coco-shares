import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { downloadDocument } from '../../services/documentService'
import { formatUploadDate } from '../CurrentMeeting/meetingFormatters'

const EMPTY_LIST_MESSAGE = 'Todavía no hay documentos.'

function DocumentItem({ document, isDownloading, onDownload }) {
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{document.title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {`Subido el ${formatUploadDate(document.uploaded_at)}`}
        </Typography>
      </Box>
      <Button
        variant="outlined"
        aria-label={`Descargar ${document.title}`}
        disabled={isDownloading}
        startIcon={isDownloading ? <CircularProgress size={16} color="inherit" /> : <DownloadOutlined />}
        onClick={() => onDownload(document)}
        sx={{ minHeight: 48, flexShrink: 0 }}
      >
        Descargar
      </Button>
    </Stack>
  )
}

function DocumentList({ documents }) {
  const [downloadingId, setDownloadingId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  const handleDownload = async (document) => {
    setErrorMessage('')
    setDownloadingId(document.id)
    try {
      await downloadDocument(document)
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setDownloadingId(null)
    }
  }

  if (documents.length === 0) return <Typography>{EMPTY_LIST_MESSAGE}</Typography>

  return (
    <Stack spacing={2}>
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      {documents.map((document) => (
        <DocumentItem
          key={document.id}
          document={document}
          isDownloading={downloadingId === document.id}
          onDownload={handleDownload}
        />
      ))}
    </Stack>
  )
}

export default DocumentList