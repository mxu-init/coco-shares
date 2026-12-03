import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { fetchReceivedRepresentationForms } from '../../services/representationFormService'
import { RECEIVED_STATUS_VIEWS, formatSentAt } from '../RepresentationFormUpload/representationFormStatus'

const SECTION_TITLE = 'Boletines recibidos'
const NO_FORMS_MESSAGE = 'Todavía no se ha recibido ningún boletín para esta junta.'
const MAILBOX_NOTICE =
  'La app no guarda copia de los boletines. Los PDF se consultan en el buzón de correo de la sociedad.'

function ReceivedFormsTable({ representationForms }) {
  return (
    <TableContainer>
      <Table size="small" aria-label={SECTION_TITLE}>
        <TableHead>
          <TableRow>
            <TableCell>Accionista</TableCell>
            <TableCell>Fecha de envío</TableCell>
            <TableCell>Estado</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {representationForms.map((representationForm) => {
            const statusView = RECEIVED_STATUS_VIEWS[representationForm.status]
            return (
              <TableRow key={representationForm.id}>
                <TableCell>{representationForm.shareholder_name}</TableCell>
                <TableCell>{formatSentAt(representationForm.sent_at)}</TableCell>
                <TableCell>
                  <Chip label={statusView.label} color={statusView.color} size="small" />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function ReceivedFormsContent({ result, isLoading }) {
  if (isLoading) return <CircularProgress size={24} aria-label="Cargando los boletines recibidos" />
  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (result.representationForms.length === 0) return <Typography>{NO_FORMS_MESSAGE}</Typography>
  return <ReceivedFormsTable representationForms={result.representationForms} />
}

function ReceivedRepresentationForms({ meetingId }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchReceivedRepresentationForms(meetingId)
      .then((representationForms) => {
        if (isCurrentRequest) setResult({ meetingId, representationForms, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meetingId, representationForms: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [meetingId])

  const isLoading = result?.meetingId !== meetingId

  return (
    <Paper component="section" variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5, mt: 3 }}>
      <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
        {SECTION_TITLE}
      </Typography>
      <Box sx={{ display: 'grid', gap: 2 }}>
        <ReceivedFormsContent result={result} isLoading={isLoading} />
        <Alert severity="info">{MAILBOX_NOTICE}</Alert>
      </Box>
    </Paper>
  )
}

export default ReceivedRepresentationForms
