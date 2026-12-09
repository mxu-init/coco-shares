import { Box, Typography } from '@mui/material'
import DocumentList from '../DocumentList/DocumentList'
import DocumentUpload from '../DocumentUpload/DocumentUpload'

const TITLE_ID = 'meeting-documents-step-title'

function MeetingDocumentsStep({ meetingId, documents, onDocumentUploaded, onDocumentDeleted }) {
  return (
    <Box component="section" aria-labelledby={TITLE_ID} sx={{ display: 'grid', gap: 2 }}>
      <Typography id={TITLE_ID} variant="h3" component="h3">
        Documentos
      </Typography>
      <Typography color="text.secondary">
        Añada la documentación de la junta. También podrá añadir más documentos después desde su ficha.
      </Typography>
      <DocumentUpload meetingId={meetingId} onDocumentUploaded={onDocumentUploaded} />
      <DocumentList documents={documents} onDocumentDeleted={onDocumentDeleted} />
    </Box>
  )
}

export default MeetingDocumentsStep
