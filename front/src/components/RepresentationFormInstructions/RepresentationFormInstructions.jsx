import { Link, Typography } from '@mui/material'
import { MEETING_DOCUMENTS_SECTION_ID } from './meetingDocumentsSection'

const DOCUMENTS_SECTION_LINK = `#${MEETING_DOCUMENTS_SECTION_ID}`

function RepresentationFormInstructions({ canSubmit }) {
  return (
    <Typography variant="body2">
      Si no va a asistir, descargue el boletín en blanco en <Link href={DOCUMENTS_SECTION_LINK}>Documentación</Link>
      {canSubmit ? ', fírmelo y súbalo en PDF. Solo puede enviar un boletín por junta.' : ' y fírmelo.'}
    </Typography>
  )
}

export default RepresentationFormInstructions
