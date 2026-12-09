import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Alert, Box, Chip, CircularProgress, Container, Typography } from '@mui/material'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import BackButton from '../../components/BackButton/BackButton'
import EmptyState from '../../components/EmptyState/EmptyState'
import MeetingOverview from '../../components/MeetingOverview/MeetingOverview'
import { withDocument, withoutDocument } from '../../components/MeetingOverview/meetingDocuments'
import { MEETING_TYPE_LABELS, PHASE_LABELS } from '../../components/MeetingSummaryCard/meetingSummaryLabels'
import PageHeader from '../../components/PageHeader/PageHeader'
import { fetchMeeting } from '../../services/meetingService'
import { MEETING_BACK_LINKS, getMeetingBackLink } from './meetingConfig'

const PAGE_GAP = { xs: 3, md: 4 }

function MeetingHeader({ meeting }) {
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <PageHeader overline="Juntas" title={meeting.title} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
        <Chip label={PHASE_LABELS[meeting.phase]} size="small" color="primary" variant="outlined" />
        <Typography variant="body2" color="text.secondary">
          {MEETING_TYPE_LABELS[meeting.type]}
        </Typography>
      </Box>
    </Box>
  )
}

function MeetingDetailContent({ result, isLoading, currentUser, onDocumentUploaded, onDocumentDeleted }) {
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando la junta" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  return (
    <>
      <MeetingHeader meeting={result.meeting} />
      <MeetingOverview
        meeting={result.meeting}
        phase={result.meeting.phase}
        currentUser={currentUser}
        onDocumentUploaded={onDocumentUploaded}
        onDocumentDeleted={onDocumentDeleted}
      />
    </>
  )
}

function MeetingDetail({ currentUser }) {
  const { meetingId } = useParams()
  const location = useLocation()
  const [result, setResult] = useState(null)
  const backLink = getMeetingBackLink(location.state)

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

  const updateMeeting = (changeMeeting) =>
    setResult((currentResult) => ({ ...currentResult, meeting: changeMeeting(currentResult.meeting) }))

  if (!isLoading && result.meeting === null && result.errorMessage === null) {
    return (
      <EmptyState
        icon={EventBusyOutlined}
        title="Junta no encontrada"
        description="La junta que busca no existe o ya no está disponible."
        actionLabel="Ver histórico de juntas"
        actionPath={MEETING_BACK_LINKS.HISTORY.path}
      />
    )
  }

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 4, md: 6 }, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: PAGE_GAP }}
    >
      <Box>
        <BackButton to={backLink.path} label={backLink.label} />
      </Box>
      <MeetingDetailContent
        result={result}
        isLoading={isLoading}
        currentUser={currentUser}
        onDocumentUploaded={(document) => updateMeeting((meeting) => withDocument(meeting, document))}
        onDocumentDeleted={(documentId) => updateMeeting((meeting) => withoutDocument(meeting, documentId))}
      />
    </Container>
  )
}

export default MeetingDetail
