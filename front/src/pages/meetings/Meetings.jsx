import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Container } from '@mui/material'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import CurrentMeeting from '../../components/CurrentMeeting/CurrentMeeting'
import EmptyState from '../../components/EmptyState/EmptyState'
import { fetchCurrentMeeting } from '../../services/meetingService'
import { MEETING_HISTORY_PATH } from './meetingConfig'

const NO_MEETING_TITLE = 'No hay ninguna junta convocada'
const NO_MEETING_DESCRIPTION =
  'Puede consultar las juntas anteriores y su documentación en el histórico.'

function MeetingsContent({ result, currentUser }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando la junta" />
      </Box>
    )
  }

  if (result.errorMessage) {
    return (
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <Alert severity="error">{result.errorMessage}</Alert>
      </Container>
    )
  }

  if (result.meeting === null) {
    return (
      <EmptyState
        icon={EventBusyOutlined}
        title={NO_MEETING_TITLE}
        description={result.noMeetingMessage ?? NO_MEETING_DESCRIPTION}
        actionLabel="Ver histórico de juntas"
        actionPath={MEETING_HISTORY_PATH}
      />
    )
  }

  return <CurrentMeeting meeting={result.meeting} currentUser={currentUser} />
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

  return <MeetingsContent result={result} currentUser={currentUser} />
}

export default Meetings