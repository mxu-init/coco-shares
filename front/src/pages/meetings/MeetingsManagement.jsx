import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Box, Button, Chip, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import AddOutlined from '@mui/icons-material/AddOutlined'
import { formatCallDateTime } from '../../components/CurrentMeeting/meetingFormatters'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { MEETING_PHASE_CHIPS, getMeetingPhase } from '../../components/MeetingStatusActions/meetingPhase'
import { fetchMeetings } from '../../services/meetingService'
import { NEW_MEETING_PATH } from './meetingConfig'

const FIRST_CALL_NUMBER = 1
const NO_MEETINGS_MESSAGE = 'Todavía no hay juntas.'

const getFirstCall = (meeting) => meeting.calls.find((call) => call.call_number === FIRST_CALL_NUMBER)

function MeetingItem({ meeting, onMeetingChange }) {
  const phaseChip = MEETING_PHASE_CHIPS[getMeetingPhase(meeting)]
  const firstCall = getFirstCall(meeting)

  return (
    <Paper component="article" variant="outlined" sx={{ p: { xs: 2, md: 3 }, display: 'grid', gap: 2 }}>
      <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}>
        <Box>
          <Typography variant="h4" component="h3">
            {meeting.title}
          </Typography>
          {firstCall && (
            <Typography variant="body2" color="text.secondary">
              {`1.ª convocatoria: ${formatCallDateTime(firstCall.starts_at)}`}
            </Typography>
          )}
        </Box>
        <Chip size="small" label={phaseChip.label} color={phaseChip.color} />
      </Stack>
      <MeetingStatusActions meeting={meeting} onMeetingChange={onMeetingChange} />
    </Paper>
  )
}

function MeetingsList({ result, onMeetingChange }) {
  if (result === null) return <LinearProgress aria-label="Cargando las juntas" />

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.meetings.length === 0) return <Typography color="text.secondary">{NO_MEETINGS_MESSAGE}</Typography>

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {result.meetings.map((meeting) => (
        <MeetingItem key={meeting.id} meeting={meeting} onMeetingChange={onMeetingChange} />
      ))}
    </Box>
  )
}

function MeetingsManagement() {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeetings()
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

  const replaceMeeting = (updatedMeeting) =>
    setResult((currentResult) => ({
      ...currentResult,
      meetings: currentResult.meetings.map((meeting) => (meeting.id === updatedMeeting.id ? updatedMeeting : meeting)),
    }))

  return (
    <Box component="section">
      <Stack direction="row" sx={{ mb: 3, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h3" component="h2">
          Juntas
        </Typography>
        <Button component={RouterLink} to={NEW_MEETING_PATH} variant="contained" startIcon={<AddOutlined />}>
          Nueva junta
        </Button>
      </Stack>
      <MeetingsList result={result} onMeetingChange={replaceMeeting} />
    </Box>
  )
}

export default MeetingsManagement
