import EditOutlined from '@mui/icons-material/EditOutlined'
import FactCheckOutlined from '@mui/icons-material/FactCheckOutlined'
import { Alert, Box, IconButton, Paper, Tooltip, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { fetchAuditFirm } from '../../services/pageContentService'
import AuditFirmDialog from '../AuditFirmDialog/AuditFirmDialog'

const NOTICE_ICON_SIZE = 40
const READING_MAX_WIDTH = 720

function AuditFirmNotice({ canManage }) {
  const [result, setResult] = useState(null)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    let isCurrentRequest = true

    fetchAuditFirm()
      .then((auditFirm) => {
        if (isCurrentRequest) setResult({ auditFirm, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ auditFirm: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const handleSaved = (savedAuditFirm) => {
    setResult({ auditFirm: savedAuditFirm, errorMessage: null })
    setIsEditing(false)
  }

  if (result?.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (!result?.auditFirm) return null

  const { auditFirm } = result

  return (
    <Paper
      variant="outlined"
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 2,
        p: { xs: 2, md: 3 },
        borderRadius: 1.5,
        maxWidth: READING_MAX_WIDTH,
        boxSizing: 'border-box',
      }}
    >
      <Box
        aria-hidden="true"
        sx={{
          width: NOTICE_ICON_SIZE,
          height: NOTICE_ICON_SIZE,
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          borderRadius: 1,
          bgcolor: 'primary.light',
          color: 'primary.main',
        }}
      >
        <FactCheckOutlined />
      </Box>
      <Typography sx={{ flex: 1, alignSelf: 'center' }}>
        Actualmente <strong>{auditFirm.body}</strong> es la firma de auditoría de cuentas de CoHispania, cuyo
        nombramiento fue aprobado por el Consejo de Administración de la sociedad.
      </Typography>
      {canManage && (
        <Tooltip title="Editar la firma auditora">
          <IconButton aria-label="Editar la firma auditora" onClick={() => setIsEditing(true)} size="small">
            <EditOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
      {canManage && isEditing && (
        <AuditFirmDialog auditFirm={auditFirm} onSaved={handleSaved} onClose={() => setIsEditing(false)} />
      )}
    </Paper>
  )
}

export default AuditFirmNotice
