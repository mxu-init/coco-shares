import { Fragment, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  LinearProgress,
} from '@mui/material'
import PublishOutlined from '@mui/icons-material/PublishOutlined'
import UnpublishedOutlined from '@mui/icons-material/UnpublishedOutlined'
import { fetchMeeting, updateMeetingStatus } from '../../services/meetingService'
import { MEETING_STATUS, getMeetingStatus } from '../../pages/meetings/meetingConfig'
import MeetingNoticeEmailFields from '../MeetingNoticeEmail/MeetingNoticeEmailFields'
import ReceivedFormsWarning from '../ReceivedFormsWarning/ReceivedFormsWarning'
import { RECEIVED_FORMS_ACTIONS } from '../ReceivedFormsWarning/receivedFormsWarningTexts'
import { buildDefaultNoticeEmail, buildNoticeData, isNoticeEmailComplete } from '../MeetingNoticeEmail/meetingNoticeEmail'

const STATUS_ACTIONS = {
  [MEETING_STATUS.DRAFT]: {
    label: 'Publicar',
    newStatus: MEETING_STATUS.PUBLISHED,
    Icon: PublishOutlined,
    title: '¿Publicar la junta?',
    description: 'La junta aparecerá en el anuncio público y en la zona privada de los accionistas.',
  },
  [MEETING_STATUS.PUBLISHED]: {
    label: 'Despublicar',
    newStatus: MEETING_STATUS.DRAFT,
    Icon: UnpublishedOutlined,
    title: '¿Despublicar la junta?',
    description: 'La junta dejará de verse en el anuncio público y en la zona privada, y volverá a borrador.',
  },
}

const hasMeetingTexts = (meeting) => meeting.announcement !== undefined

function MeetingStatusActions({ meeting, onMeetingChange, onError, isCompact = false, isDisabled = false }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isWorking, setIsWorking] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const [noticeSource, setNoticeSource] = useState(null)
  const [noticeEmail, setNoticeEmail] = useState(null)
  const isPublishing = getMeetingStatus(meeting) === MEETING_STATUS.DRAFT
  const action = STATUS_ACTIONS[getMeetingStatus(meeting)]
  const { Icon } = action
  const titleId = `meeting-status-title-${meeting.id}`
  const descriptionId = `meeting-status-description-${meeting.id}`
  const reportError = onError ?? setErrorMessage
  const Wrapper = isCompact ? Fragment : Box

  const confirmAction = async () => {
    setIsDialogOpen(false)
    setErrorMessage(null)
    setIsWorking(true)
    const noticeData = buildNoticeData(noticeEmail)
    try {
      onMeetingChange(await updateMeetingStatus(meeting.id, action.newStatus, noticeData))
    } catch (error) {
      reportError(error.message)
    }
    setIsWorking(false)
  }

  const applyNoticeSource = (source) => {
    setNoticeSource(source)
    setNoticeEmail(buildDefaultNoticeEmail(source))
  }

  const loadNoticeEmail = async () => {
    setNoticeEmail(null)
    if (hasMeetingTexts(meeting)) {
      applyNoticeSource(meeting)
      return
    }
    try {
      applyNoticeSource(await fetchMeeting(meeting.id))
    } catch (error) {
      setIsDialogOpen(false)
      reportError(error.message)
    }
  }

  const openDialog = () => {
    setIsDialogOpen(true)
    if (isPublishing) loadNoticeEmail()
  }

  const renderDialogDetails = () => {
    if (!isPublishing) return <ReceivedFormsWarning meetingId={meeting.id} action={RECEIVED_FORMS_ACTIONS.UNPUBLISH} />
    if (!noticeEmail) return <LinearProgress aria-label="Cargando el correo de convocatoria" sx={{ mt: 2 }} />
    return (
      <Box sx={{ mt: 2 }}>
        <MeetingNoticeEmailFields meeting={noticeSource} noticeEmail={noticeEmail} onChange={setNoticeEmail} />
      </Box>
    )
  }

  const canConfirm = !isPublishing || (noticeEmail !== null && isNoticeEmailComplete(noticeEmail))

  const trigger = isCompact ? (
    <IconButton aria-label={`${action.label} ${meeting.title}`} disabled={isWorking || isDisabled} onClick={openDialog}>
      <Icon />
    </IconButton>
  ) : (
    <Button variant="contained" startIcon={<Icon />} disabled={isWorking || isDisabled} onClick={openDialog}>
      {action.label}
    </Button>
  )

  return (
    <Wrapper>
      {trigger}
      {errorMessage && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {errorMessage}
        </Alert>
      )}
      <Dialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        fullWidth={isPublishing}
        maxWidth={isPublishing ? 'md' : 'sm'}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <DialogTitle id={titleId}>{action.title}</DialogTitle>
        <DialogContent>
          <DialogContentText id={descriptionId}>{action.description}</DialogContentText>
          {renderDialogDetails()}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={confirmAction} disabled={!canConfirm}>
            {action.label}
          </Button>
        </DialogActions>
      </Dialog>
    </Wrapper>
  )
}

export default MeetingStatusActions
