import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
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
import AddOutlined from '@mui/icons-material/AddOutlined'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import DeleteMeetingDialog from '../../components/DeleteMeetingDialog/DeleteMeetingDialog'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { PHASE_LABELS, formatLastCallDate } from '../../components/MeetingSummaryCard/meetingSummaryLabels'
import {
  MEETING_PHASES,
  MEETING_STATUS_CHANGED_MESSAGES,
  NEW_MEETING_PATH,
  getEditMeetingPath,
  getMeetingPath,
} from '../meetings/meetingConfig'
import { deleteMeeting, fetchMeetings } from '../../services/meetingService'

const ALL_PHASES = ''
const EDITABLE_PHASES = [MEETING_PHASES.DRAFT, MEETING_PHASES.CURRENT]
const DELETED_MEETING_MESSAGE = 'La junta se ha borrado'
const PHASE_OPTIONS = [{ value: ALL_PHASES, label: 'Todas' }, ...Object.entries(PHASE_LABELS).map(([value, label]) => ({ value, label }))]

function MeetingActions({ meeting, onDelete, onStatusChange, onError }) {
  return (
    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
      {EDITABLE_PHASES.includes(meeting.phase) && (
        <>
          <MeetingStatusActions meeting={meeting} onMeetingChange={onStatusChange} onError={onError} isCompact />
          <IconButton component={RouterLink} to={getEditMeetingPath(meeting.id)} aria-label={`Editar ${meeting.title}`}>
            <EditOutlined />
          </IconButton>
        </>
      )}
      {meeting.phase === MEETING_PHASES.DRAFT && (
        <IconButton aria-label={`Borrar ${meeting.title}`} onClick={() => onDelete(meeting)}>
          <DeleteOutlined />
        </IconButton>
      )}
    </TableCell>
  )
}

function MeetingsTable({ meetings, onDelete, onStatusChange, onError }) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Junta</TableCell>
          <TableCell>Fase</TableCell>
          <TableCell>Última convocatoria</TableCell>
          <TableCell aria-label="Acciones" />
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
            <MeetingActions meeting={meeting} onDelete={onDelete} onStatusChange={onStatusChange} onError={onError} />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function ManagementMeetings() {
  const [phase, setPhase] = useState(ALL_PHASES)
  const [result, setResult] = useState(null)
  const [meetingToDelete, setMeetingToDelete] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [reloadVersion, setReloadVersion] = useState(0)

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
  }, [phase, reloadVersion])

  const isLoading = result?.phase !== phase

  const changePhase = (event) => {
    setPhase(event.target.value)
    setFeedback(null)
  }

  const showError = (message) => setFeedback({ severity: 'error', message })

  const changeMeetingStatus = (updatedMeeting) => {
    setFeedback({ severity: 'success', message: MEETING_STATUS_CHANGED_MESSAGES[updatedMeeting.status] })
    setReloadVersion((version) => version + 1)
  }

  const removeMeeting = async () => {
    const meeting = meetingToDelete
    setMeetingToDelete(null)
    try {
      await deleteMeeting(meeting.id)
      setResult((currentResult) => ({
        ...currentResult,
        meetings: currentResult.meetings.filter(({ id }) => id !== meeting.id),
      }))
      setFeedback({ severity: 'success', message: DELETED_MEETING_MESSAGE })
    } catch (error) {
      showError(error.message)
    }
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2 }}>
        <Typography variant="h5">Gestión de juntas</Typography>
        <Button variant="contained" component={RouterLink} to={NEW_MEETING_PATH} startIcon={<AddOutlined />}>
          Nueva junta
        </Button>
      </Box>
      <Select
        size="small"
        value={phase}
        onChange={changePhase}
        inputProps={{ 'aria-label': 'Filtrar por fase' }}
        sx={{ mb: 2, minWidth: 180 }}
      >
        {PHASE_OPTIONS.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </Select>
      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}
      {isLoading && <CircularProgress aria-label="Cargando las juntas" />}
      {!isLoading && result.errorMessage && <Alert severity="error">{result.errorMessage}</Alert>}
      {!isLoading && !result.errorMessage && (
        <MeetingsTable
          meetings={result.meetings}
          onDelete={setMeetingToDelete}
          onStatusChange={changeMeetingStatus}
          onError={showError}
        />
      )}
      {meetingToDelete && (
        <DeleteMeetingDialog meeting={meetingToDelete} onCancel={() => setMeetingToDelete(null)} onConfirm={removeMeeting} />
      )}
    </Box>
  )
}

export default ManagementMeetings
