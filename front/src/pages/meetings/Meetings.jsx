import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Typography } from '@mui/material'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import EmptyState from '../../components/EmptyState/EmptyState'
import MeetingOverview from '../../components/MeetingOverview/MeetingOverview'
import { withDocument, withoutDocument } from '../../components/MeetingOverview/meetingDocuments'
import { fetchCurrentMeeting } from '../../services/meetingService'
import { MEETING_HISTORY_PATH, MEETING_PHASES } from './meetingConfig'

const NO_MEETING_TITLE = 'No hay ninguna junta convocada'
const NO_MEETING_DESCRIPTION =
  'Puede consultar las juntas anteriores y su documentación en el histórico.'

function MeetingsContent({ result, currentUser, onDocumentUploaded, onDocumentDeleted }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando la junta" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.meeting === null) {
    return (
      <EmptyState
        icon={EventBusyOutlined}
        title={NO_MEETING_TITLE}
        titleComponent="h2"
        description={result.noMeetingMessage ?? NO_MEETING_DESCRIPTION}
        actionLabel="Ver histórico de juntas"
        actionPath={MEETING_HISTORY_PATH}
      />
    )
  }

  return (
    <Box sx={{ display: 'grid', gap: { xs: 3, md: 4 } }}>
      <Typography variant="h3" component="h2">
        {result.meeting.title}
      </Typography>
      <MeetingOverview
        meeting={result.meeting}
        phase={MEETING_PHASES.CURRENT}
        currentUser={currentUser}
        onDocumentUploaded={onDocumentUploaded}
        onDocumentDeleted={onDocumentDeleted}
      />
    </Box>
  )
}

function Meetings({ currentUser }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchCurrentMeeting()
      .then((currentMeeting) => {
        if (isCurrentRequest) setResult({ ...currentMeeting, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meeting: null, noMeetingMessage: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const updateMeeting = (changeMeeting) =>
    setResult((currentResult) => ({ ...currentResult, meeting: changeMeeting(currentResult.meeting) }))

  return (
    <MeetingsContent
      result={result}
      currentUser={currentUser}
      onDocumentUploaded={(document) => updateMeeting((meeting) => withDocument(meeting, document))}
      onDocumentDeleted={(documentId) => updateMeeting((meeting) => withoutDocument(meeting, documentId))}
    />
  )
}

export default Meetings
