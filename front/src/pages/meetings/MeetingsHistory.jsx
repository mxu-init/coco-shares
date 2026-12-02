import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Container, Typography } from '@mui/material'
import MeetingSummaryCard from '../../components/MeetingSummaryCard/MeetingSummaryCard'
import { fetchMeetings } from '../../services/meetingService'
import { HISTORIC_PHASE } from './meetingConfig'


function MeetingHistoryContent({ result }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando el histórico de juntas" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.meetings.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary">
        Todavía no hay juntas anteriores.
      </Typography>
    )
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {result.meetings.map((meeting) => (
        <MeetingSummaryCard key={meeting.id} meeting={meeting} />
      ))}
    </Box>
  )
}

function MeetingHistory() {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeetings(HISTORIC_PHASE)
      .then((meetings) => {
        if (isCurrentRequest) setResult({ meetings, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meetings: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography variant="h1" sx={{ mb: { xs: 3, md: 4 } }}>
        Histórico de juntas
      </Typography>
      <MeetingHistoryContent result={result} />
    </Container>
  )
}

export default MeetingHistory
