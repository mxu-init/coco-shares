import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import DocumentList from '../DocumentList/DocumentList'
import DocumentUpload from '../DocumentUpload/DocumentUpload'

const TITLE_ID = 'meeting-documents-step-title'

function MeetingDocumentsStep({ meetingId }) {
  const [documents, setDocuments] = useState([])

  const addDocument = (document) => setDocuments((currentDocuments) => [...currentDocuments, document])
  const removeDocument = (documentId) =>
    setDocuments((currentDocuments) => currentDocuments.filter((document) => document.id !== documentId))

  return (
    <Box component="section" aria-labelledby={TITLE_ID} sx={{ display: 'grid', gap: 2 }}>
      <Typography id={TITLE_ID} variant="h3" component="h3">
        Documentos
      </Typography>
      <Typography color="text.secondary">
        Añada la documentación de la junta. También podrá añadir más documentos después desde su ficha.
      </Typography>
      <DocumentUpload meetingId={meetingId} onDocumentUploaded={addDocument} />
      <DocumentList documents={documents} onDocumentDeleted={removeDocument} />
    </Box>
  )
}

export default MeetingDocumentsStep
