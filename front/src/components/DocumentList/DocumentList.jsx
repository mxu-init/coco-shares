import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import { Alert, Box, CircularProgress, IconButton, Paper, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { downloadDocument } from '../../services/documentService'
import { formatShortDate } from '../CurrentMeeting/meetingFormatters'
import DeleteDocumentAction from '../DeleteDocumentAction/DeleteDocumentAction'

const EMPTY_LIST_MESSAGE = 'Todavía no hay documentos.'
const DOCUMENT_ICON_SIZE = 40
const ACTION_SIZE = 48
const DOWNLOAD_PROGRESS_SIZE = 20
const DOCUMENT_ROW_MIN_HEIGHT = 64

function DocumentItem({ document, isDownloading, onDownload, onDeleted }) {
  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        minHeight: DOCUMENT_ROW_MIN_HEIGHT,
        py: 1.5,
        pl: 2,
        pr: 1,
        '& + &': { borderTop: 1, borderColor: 'divider' },
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          width: DOCUMENT_ICON_SIZE,
          height: DOCUMENT_ICON_SIZE,
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          borderRadius: 1,
          bgcolor: 'primary.light',
          color: 'primary.main',
        }}
      >
        <PictureAsPdfOutlined />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, display: 'grid' }}>
        <Typography variant="subtitle1" sx={{ overflowWrap: 'anywhere' }}>
          {document.title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {`PDF · subido el ${formatShortDate(document.uploaded_at)}`}
        </Typography>
      </Box>
      <IconButton
        color="primary"
        aria-label={`Descargar ${document.title}`}
        disabled={isDownloading}
        onClick={() => onDownload(document)}
        sx={{ width: ACTION_SIZE, height: ACTION_SIZE }}
      >
        {isDownloading ? <CircularProgress size={DOWNLOAD_PROGRESS_SIZE} color="inherit" /> : <DownloadOutlined />}
      </IconButton>
      {onDeleted && <DeleteDocumentAction document={document} onDeleted={onDeleted} isCompact />}
    </Box>
  )
}

function ListFrame({ isEmbedded, children }) {
  if (isEmbedded) return <Box sx={{ borderTop: 1, borderColor: 'divider' }}>{children}</Box>

  return (
    <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
      {children}
    </Paper>
  )
}

function DocumentList({ documents, onDocumentDeleted, isEmbedded = false }) {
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

  if (documents.length === 0) {
    return (
      <ListFrame isEmbedded={isEmbedded}>
        <Typography color="text.secondary" sx={{ p: 2 }}>
          {EMPTY_LIST_MESSAGE}
        </Typography>
      </ListFrame>
    )
  }

  return (
    <Stack spacing={2}>
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <ListFrame isEmbedded={isEmbedded}>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {documents.map((document) => (
            <DocumentItem
              key={document.id}
              document={document}
              isDownloading={downloadingId === document.id}
              onDownload={handleDownload}
              onDeleted={onDocumentDeleted}
            />
          ))}
        </Box>
      </ListFrame>
    </Stack>
  )
}

export default DocumentList
