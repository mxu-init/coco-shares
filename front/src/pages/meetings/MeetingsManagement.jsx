import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Container, MenuItem, TextField, Typography } from '@mui/material'
import MeetingSummaryCard from '../../components/MeetingSummaryCard/MeetingSummaryCard'
import { fetchMeetings } from '../../services/meetingService'
import { ALL_PHASES, MEETING_PHASE_LABELS } from './meetingConfig'

function MeetingsManagementContent({ result, isLoading }) {
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando las juntas" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.meetings.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary">
        No hay juntas en esta fase.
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

function MeetingsManagement() {
  const [phase, setPhase] = useState(ALL_PHASES)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeetings(phase === ALL_PHASES ? undefined : phase)
      .then((meetings) => {
        if (isCurrentRequest) setResult({ phase, meetings, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ phase, meetings: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [phase])

  const isLoading = result?.phase !== phase

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography variant="h1" sx={{ mb: { xs: 3, md: 4 } }}>
        Gestión de juntas
      </Typography>
      <TextField
        select
        label="Fase"
        value={phase}
        onChange={(event) => setPhase(event.target.value)}
        sx={{ mb: 3, minWidth: 200 }}
      >
        {Object.entries(MEETING_PHASE_LABELS).map(([value, label]) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </TextField>
      <MeetingsManagementContent result={result} isLoading={isLoading} />
    </Container>
  )
}

export default MeetingsManagement