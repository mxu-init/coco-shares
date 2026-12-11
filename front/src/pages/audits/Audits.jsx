import Add from '@mui/icons-material/Add'
import { Alert, Box, Button, CircularProgress, Container, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import AuditFirmNotice from '../../components/AuditFirmNotice/AuditFirmNotice'
import AuditReportDialog from '../../components/AuditReportDialog/AuditReportDialog'
import AuditReportList from '../../components/AuditReportList/AuditReportList'
import DeleteAuditReportDialog from '../../components/DeleteAuditReportDialog/DeleteAuditReportDialog'
import PageHeader from '../../components/PageHeader/PageHeader'
import { fetchAuditReports } from '../../services/auditReportService'
import { MANAGEMENT_ROLES } from '../../userRoles'

const NEW_AUDIT_REPORT = { isNew: true }

function AuditReportsContent({ result, canManage, onEdit, onDelete }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando informes de auditoría" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.auditReports.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary">
        Todavía no hay informes de auditoría.
      </Typography>
    )
  }

  return (
    <AuditReportList auditReports={result.auditReports} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />
  )
}

function Audits({ currentUser }) {
  const [result, setResult] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)
  const [editedAuditReport, setEditedAuditReport] = useState(null)
  const [deletedAuditReport, setDeletedAuditReport] = useState(null)
  const canManage = MANAGEMENT_ROLES.includes(currentUser?.role)

  useEffect(() => {
    let isCurrentRequest = true

    fetchAuditReports()
      .then((auditReports) => {
        if (isCurrentRequest) setResult({ auditReports, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ auditReports: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [reloadCount])

  const reloadAuditReports = () => {
    setEditedAuditReport(null)
    setDeletedAuditReport(null)
    setReloadCount((count) => count + 1)
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 }, display: 'grid', gap: { xs: 3, md: 4 } }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <PageHeader overline="Sociedad" title="Auditoría de cuentas" />
        {canManage && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setEditedAuditReport(NEW_AUDIT_REPORT)}
            sx={{ minHeight: 48 }}
          >
            Añadir informe
          </Button>
        )}
      </Box>
      <Typography color="text.secondary">
        A continuación tiene a su disposición los informes de auditoría de cuentas de la sociedad de los últimos
        ejercicios.
      </Typography>
      <AuditFirmNotice canManage={canManage} />
      <AuditReportsContent
        result={result}
        canManage={canManage}
        onEdit={setEditedAuditReport}
        onDelete={setDeletedAuditReport}
      />
      {canManage && editedAuditReport && (
        <AuditReportDialog
          auditReport={editedAuditReport.isNew ? null : editedAuditReport}
          onSaved={reloadAuditReports}
          onClose={() => setEditedAuditReport(null)}
        />
      )}
      {canManage && deletedAuditReport && (
        <DeleteAuditReportDialog
          auditReport={deletedAuditReport}
          onDeleted={reloadAuditReports}
          onClose={() => setDeletedAuditReport(null)}
        />
      )}
    </Container>
  )
}

export default Audits
