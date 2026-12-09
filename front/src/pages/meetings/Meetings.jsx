import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress } from '@mui/material'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import CurrentMeeting from '../../components/CurrentMeeting/CurrentMeeting'
import EmptyState from '../../components/EmptyState/EmptyState'
import { fetchCurrentMeeting } from '../../services/meetingService'
import { MEETING_HISTORY_PATH } from './meetingConfig'

const NO_MEETING_TITLE = 'No hay ninguna junta convocada'
const NO_MEETING_DESCRIPTION =
  'Puede consultar las juntas anteriores y su documentación en el histórico.'

const withDocument = (meeting, document) => ({ ...meeting, documents: [...meeting.documents, document] })

const withoutDocument = (meeting, documentId) => ({
  ...meeting,
  documents: meeting.documents.filter((document) => document.id !== documentId),
})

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
    <CurrentMeeting
      meeting={result.meeting}
      currentUser={currentUser}
      onDocumentUploaded={onDocumentUploaded}
      onDocumentDeleted={onDocumentDeleted}
    />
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
