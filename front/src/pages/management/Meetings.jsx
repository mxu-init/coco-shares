import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Alert,
  Box,
  CircularProgress,
  Link,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { PHASE_LABELS, formatLastCallDate } from '../../components/MeetingSummaryCard/meetingSummaryLabels'
import { getMeetingPath } from '../meetings/meetingConfig'
import { fetchMeetings } from '../../services/meetingService'

const ALL_PHASES = ''
const PHASE_OPTIONS = [{ value: ALL_PHASES, label: 'Todas' }, ...Object.entries(PHASE_LABELS).map(([value, label]) => ({ value, label }))]

function MeetingsTable({ meetings }) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Junta</TableCell>
          <TableCell>Fase</TableCell>
          <TableCell>Última convocatoria</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {meetings.map((meeting) => (
          <TableRow key={meeting.id} hover>
            <TableCell>
              <Link component={RouterLink} to={getMeetingPath(meeting.id)}>
                {meeting.title}
              </Link>
            </TableCell>
            <TableCell>{PHASE_LABELS[meeting.phase]}</TableCell>
            <TableCell>{formatLastCallDate(meeting.last_call_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function ManagementMeetings() {
  const [phase, setPhase] = useState(ALL_PHASES)
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeetings(phase || undefined)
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
    <Box>
      <Typography variant="h5" gutterBottom>
        Gestión de juntas
      </Typography>
      <Select
        size="small"
        value={phase}
        onChange={(event) => setPhase(event.target.value)}
        inputProps={{ 'aria-label': 'Filtrar por fase' }}
        sx={{ mb: 2, minWidth: 180 }}
      >
        {PHASE_OPTIONS.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      {isLoading && <CircularProgress aria-label="Cargando las juntas" />}
      {!isLoading && result.errorMessage && <Alert severity="error">{result.errorMessage}</Alert>}
      {!isLoading && !result.errorMessage && <MeetingsTable meetings={result.meetings} />}
    </Box>
  )
}

export default ManagementMeetings
