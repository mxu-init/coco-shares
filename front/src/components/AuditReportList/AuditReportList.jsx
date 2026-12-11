import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import DownloadOutlined from '@mui/icons-material/DownloadOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import PictureAsPdfOutlined from '@mui/icons-material/PictureAsPdfOutlined'
import { Alert, Box, CircularProgress, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material'
import { useState } from 'react'
import { downloadAuditReport } from '../../services/auditReportService'

const DOCUMENT_ICON_SIZE = 40
const ACTION_SIZE = 48
const DOWNLOAD_PROGRESS_SIZE = 20
const ROW_MIN_HEIGHT = 64
const LIST_MAX_WIDTH = 720

const buildAuditReportTitle = (auditReport) => `Informe de auditoría del ejercicio ${auditReport.fiscal_year}`

function AuditReportItem({ auditReport, isDownloading, canManage, onDownload, onEdit, onDelete }) {
  const title = buildAuditReportTitle(auditReport)

  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 1.5,
        minHeight: ROW_MIN_HEIGHT,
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
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {`Auditor: ${auditReport.auditor_name} · PDF`}
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', gap: 0.5 }}>
        <IconButton
          color="primary"
          aria-label={`Descargar ${title}`}
          disabled={isDownloading}
          onClick={() => onDownload(auditReport)}
          sx={{ width: ACTION_SIZE, height: ACTION_SIZE }}
        >
          {isDownloading ? <CircularProgress size={DOWNLOAD_PROGRESS_SIZE} color="inherit" /> : <DownloadOutlined />}
        </IconButton>
        {canManage && (
          <>
            <Tooltip title="Editar informe">
              <IconButton
                aria-label={`Editar ${title}`}
                onClick={() => onEdit(auditReport)}
                sx={{ width: ACTION_SIZE, height: ACTION_SIZE }}
              >
                <EditOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Eliminar informe">
              <IconButton
                aria-label={`Eliminar ${title}`}
                color="error"
                onClick={() => onDelete(auditReport)}
                sx={{ width: ACTION_SIZE, height: ACTION_SIZE }}
              >
                <DeleteOutlined fontSize="small" />
              </IconButton>
            </Tooltip>
          </>
        )}
      </Box>
    </Box>
  )
}

function AuditReportList({ auditReports, canManage, onEdit, onDelete }) {
  const [downloadingId, setDownloadingId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  const handleDownload = async (auditReport) => {
    setErrorMessage('')
    setDownloadingId(auditReport.id)
    try {
      await downloadAuditReport(auditReport)
    } catch (error) {
      setErrorMessage(error.message)
    }
    setDownloadingId(null)
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: LIST_MAX_WIDTH }}>
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
        <Box component="ul" aria-label="Informes de auditoría" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {auditReports.map((auditReport) => (
            <AuditReportItem
              key={auditReport.id}
              auditReport={auditReport}
              isDownloading={downloadingId === auditReport.id}
              canManage={canManage}
              onDownload={handleDownload}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </Box>
      </Paper>
    </Stack>
  )
}

export default AuditReportList
