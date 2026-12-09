import { Box, Button, Typography } from '@mui/material'
import DocumentList from '../DocumentList/DocumentList'
import DocumentUpload from '../DocumentUpload/DocumentUpload'
import MeetingStepper from '../MeetingStepper/MeetingStepper'
import { DOCUMENTS_STEP, MEETING_WIZARD_STEPS } from '../MeetingStepper/meetingSteps'

const TITLE_ID = 'meeting-documents-step-title'

function MeetingDocumentsStep({ meetingId, documents, notice, onDocumentsChange, onBack, children }) {
  const addDocument = (document) => onDocumentsChange([...documents, document])
  const removeDocument = (documentId) => onDocumentsChange(documents.filter((document) => document.id !== documentId))

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <MeetingStepper activeStep={DOCUMENTS_STEP} steps={MEETING_WIZARD_STEPS} />
      {notice}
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
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Button variant="outlined" onClick={onBack}>
          Anterior
        </Button>
        {children}
      </Box>
    </Box>
  )
}

export default MeetingDocumentsStep
