import { Alert, Box, Link, Typography } from '@mui/material'
import { MEETING_DOCUMENTS_SECTION_ID } from './meetingDocumentsSection'

const DOCUMENTS_SECTION_LINK = `#${MEETING_DOCUMENTS_SECTION_ID}`
const TEMPLATE_NOT_AVAILABLE_MESSAGE =
  'La plantilla del boletín aún no está disponible. Vuelva a consultarlo más adelante.'

function RepresentationFormInstructions({ canSubmit, hasDocuments }) {
  return (
    <Box>
      <Typography sx={{ mb: 1 }}>Si no va a asistir, puede delegar su voto con el boletín de representación:</Typography>
      <Box component="ol" sx={{ m: 0, pl: 3, display: 'grid', gap: 0.5 }}>
        <Typography component="li">
          Descargue la plantilla del boletín en la sección <Link href={DOCUMENTS_SECTION_LINK}>Documentación</Link>.
        </Typography>
        <Typography component="li">Rellénela y fírmela.</Typography>
        {canSubmit && (
          <Typography component="li">Súbala en PDF en esta sección. Solo puede enviar un boletín por junta.</Typography>
        )}
      </Box>
      {!hasDocuments && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {TEMPLATE_NOT_AVAILABLE_MESSAGE}
        </Alert>
      )}
    </Box>
  )
}

export default RepresentationFormInstructions
