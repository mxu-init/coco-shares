import { useEffect, useState } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Link,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import AddOutlined from '@mui/icons-material/AddOutlined'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import DeleteMeetingDialog from '../../components/DeleteMeetingDialog/DeleteMeetingDialog'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { PHASE_LABELS, formatLastCallDate } from '../../components/MeetingSummaryCard/meetingSummaryLabels'
import {
  MEETING_BACK_LINKS,
  MEETING_PHASES,
  NEW_MEETING_PATH,
  buildMeetingLinkState,
  getEditMeetingPath,
  getMeetingPath,
} from '../meetings/meetingConfig'
import { buildStatusChangeFeedback } from '../meetings/meetingStatusFeedback'
import { deleteMeeting, fetchMeetings } from '../../services/meetingService'

const ALL_PHASES = ''
const EDITABLE_PHASES = [MEETING_PHASES.DRAFT, MEETING_PHASES.CURRENT]
const DELETED_MEETING_MESSAGE = 'La junta se ha borrado'
const PHASE_OPTIONS = [{ value: ALL_PHASES, label: 'Todas' }, ...Object.entries(PHASE_LABELS).map(([value, label]) => ({ value, label }))]
const PHASE_CHIP_COLORS = {
  [MEETING_PHASES.DRAFT]: 'default',
  [MEETING_PHASES.CURRENT]: 'success',
  [MEETING_PHASES.HISTORIC]: 'info',
}
const SELECT_SLOT_PROPS = { select: { displayEmpty: true }, inputLabel: { shrink: true } }
const MOBILE_ROW_BODY_FLEX = '1 1 180px'
const TABLE_COLUMNS_COUNT = 4
const EMPTY_MEETINGS_MESSAGE = 'No se han encontrado juntas.'

function MeetingActions({ meeting, onDelete, onStatusChange, onError }) {
  return (
    <>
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
    </>
  )
}

function MeetingLink({ meeting }) {
  return (
    <Link
      component={RouterLink}
      to={getMeetingPath(meeting.id)}
      state={buildMeetingLinkState(MEETING_BACK_LINKS.MANAGEMENT)}
      underline="hover"
    >
      {meeting.title}
    </Link>
  )
}

function PhaseChip({ phase }) {
  return <Chip size="small" label={PHASE_LABELS[phase]} color={PHASE_CHIP_COLORS[phase]} />
}

function MeetingsMobileList({ meetings, isEmpty, ...actionProps }) {
  if (isEmpty) return <Typography sx={{ p: 2, textAlign: 'center' }}>{EMPTY_MEETINGS_MESSAGE}</Typography>

  return (
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {meetings.map((meeting) => (
        <Box
          component="li"
          key={meeting.id}
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            columnGap: 1,
            py: 1.5,
            pl: 2,
            pr: 1,
            '& + &': { borderTop: 1, borderColor: 'divider' },
          }}
        >
          <Box sx={{ flex: MOBILE_ROW_BODY_FLEX, minWidth: 0, display: 'grid', gap: 0.5, py: 1 }}>
            <MeetingLink meeting={meeting} />
            <Typography variant="body2" color="text.secondary">
              {formatLastCallDate(meeting.last_call_at)}
            </Typography>
            <Box>
              <PhaseChip phase={meeting.phase} />
            </Box>
          </Box>
          <Box sx={{ display: 'flex', ml: 'auto' }}>
            <MeetingActions meeting={meeting} {...actionProps} />
          </Box>
        </Box>
      ))}
    </Box>
  )
}

function MeetingsTable({ meetings, isEmpty, onDelete, onStatusChange, onError }) {
  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Junta</TableCell>
            <TableCell>Fase</TableCell>
            <TableCell>Última convocatoria</TableCell>
            <TableCell align="right">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {meetings.map((meeting) => (
            <TableRow key={meeting.id} hover>
              <TableCell>
                <MeetingLink meeting={meeting} />
              </TableCell>
              <TableCell>
                <PhaseChip phase={meeting.phase} />
              </TableCell>
              <TableCell>{formatLastCallDate(meeting.last_call_at)}</TableCell>
              <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                <MeetingActions meeting={meeting} onDelete={onDelete} onStatusChange={onStatusChange} onError={onError} />
              </TableCell>
            </TableRow>
          ))}
          {isEmpty && (
            <TableRow>
              <TableCell colSpan={TABLE_COLUMNS_COUNT} align="center">
                {EMPTY_MEETINGS_MESSAGE}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function MeetingsListView({ isMobile, ...listProps }) {
  if (isMobile) return <MeetingsMobileList {...listProps} />
  return <MeetingsTable {...listProps} />
}

const buildInitialFeedback = (locationState) => locationState?.feedback ?? null

function ManagementMeetings() {
  const [phase, setPhase] = useState(ALL_PHASES)
  const [result, setResult] = useState(null)
  const [meetingToDelete, setMeetingToDelete] = useState(null)
  const location = useLocation()
  const [feedback, setFeedback] = useState(() => buildInitialFeedback(location.state))
  const [reloadVersion, setReloadVersion] = useState(0)
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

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
  const meetings = result?.meetings ?? []
  const isEmpty = !isLoading && !result.errorMessage && meetings.length === 0

  const changePhase = (event) => {
    setPhase(event.target.value)
    setFeedback(null)
  }

  const showError = (message) => setFeedback({ severity: 'error', message })

  const changeMeetingStatus = (updatedMeeting) => {
    setFeedback(buildStatusChangeFeedback(updatedMeeting))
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
    <Box component="section">
      <Stack direction="row" sx={{ mb: 3, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h3" component="h2">
          Gestión de juntas
        </Typography>
        <Button component={RouterLink} to={NEW_MEETING_PATH} variant="contained" startIcon={<AddOutlined />}>
          Nueva junta
        </Button>
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          select
          label="Fase"
          value={phase}
          onChange={changePhase}
          slotProps={SELECT_SLOT_PROPS}
          sx={{ minWidth: 180 }}
        >
          {PHASE_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      {feedback && (
        <Alert severity={feedback.severity} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}
      {!isLoading && result.errorMessage && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {result.errorMessage}
        </Alert>
      )}

      <Paper variant="outlined">
        {isLoading ? <LinearProgress aria-label="Cargando las juntas" /> : <Box sx={{ height: 4 }} />}
        <MeetingsListView
          isMobile={isMobile}
          meetings={meetings}
          isEmpty={isEmpty}
          onDelete={setMeetingToDelete}
          onStatusChange={changeMeetingStatus}
          onError={showError}
        />
      </Paper>
      {meetingToDelete && (
        <DeleteMeetingDialog meeting={meetingToDelete} onCancel={() => setMeetingToDelete(null)} onConfirm={removeMeeting} />
      )}
    </Box>
  )
}

export default ManagementMeetings
