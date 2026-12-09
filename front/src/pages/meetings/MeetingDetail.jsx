import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Box, CircularProgress, Container } from '@mui/material'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import BackButton from '../../components/BackButton/BackButton'
import EmptyState from '../../components/EmptyState/EmptyState'
import MeetingDetails from '../../components/MeetingDetails/MeetingDetails'
import MeetingSection from '../../components/MeetingSection/MeetingSection'
import ReceivedRepresentationForms, {
  RECEIVED_FORMS_TITLE,
} from '../../components/ReceivedRepresentationForms/ReceivedRepresentationForms'
import { canViewReceivedRepresentationForms } from '../../components/RepresentationFormUpload/representationFormRules'
import { fetchMeeting } from '../../services/meetingService'
import { MANAGEMENT_ROLES } from '../../userRoles'
import { MEETING_HISTORY_PATH } from './meetingConfig'

function MeetingDetailContent({ result, isLoading, onDocumentDeleted }) {
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando la junta" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  return <MeetingDetails meeting={result.meeting} onDocumentDeleted={onDocumentDeleted} />
}

const withoutDocument = (meeting, documentId) => ({
  ...meeting,
  documents: meeting.documents.filter((document) => document.id !== documentId),
})

function MeetingDetail({ currentUser }) {
  const { meetingId } = useParams()
  const [result, setResult] = useState(null)
  const canManageDocuments = MANAGEMENT_ROLES.includes(currentUser.role)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeeting(meetingId)
      .then((meeting) => {
        if (isCurrentRequest) setResult({ meetingId, meeting, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meetingId, meeting: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [meetingId])

  const isLoading = result?.meetingId !== meetingId

  const removeDocument = (documentId) =>
    setResult((currentResult) => ({ ...currentResult, meeting: withoutDocument(currentResult.meeting, documentId) }))

  if (!isLoading && result.meeting === null && result.errorMessage === null) {
    return (
      <EmptyState
        icon={EventBusyOutlined}
        title="Junta no encontrada"
        description="La junta que busca no existe o ya no está disponible."
        actionLabel="Ver histórico de juntas"
        actionPath={MEETING_HISTORY_PATH}
      />
    )
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <BackButton to={MEETING_HISTORY_PATH} label="Volver al histórico" />
      <MeetingDetailContent
        result={result}
        isLoading={isLoading}
        onDocumentDeleted={canManageDocuments ? removeDocument : undefined}
      />
      {!isLoading && result.meeting && canViewReceivedRepresentationForms(currentUser) && (
        <Box sx={{ mt: 3 }}>
          <MeetingSection title={RECEIVED_FORMS_TITLE}>
            <ReceivedRepresentationForms meetingId={result.meeting.id} />
          </MeetingSection>
        </Box>
      )}
    </Container>
  )
}

export default MeetingDetail
