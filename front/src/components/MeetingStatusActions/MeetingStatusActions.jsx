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
} from '@mui/material'
import PublishOutlined from '@mui/icons-material/PublishOutlined'
import UnpublishedOutlined from '@mui/icons-material/UnpublishedOutlined'
import { updateMeetingStatus } from '../../services/meetingService'
import { MEETING_STATUS, getMeetingStatus } from '../../pages/meetings/meetingConfig'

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

function MeetingStatusActions({ meeting, onMeetingChange, onError, isCompact = false, isDisabled = false }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isWorking, setIsWorking] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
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
    try {
      onMeetingChange(await updateMeetingStatus(meeting.id, action.newStatus))
    } catch (error) {
      reportError(error.message)
    } finally {
      setIsWorking(false)
    }
  }

  const openDialog = () => setIsDialogOpen(true)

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
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <DialogTitle id={titleId}>{action.title}</DialogTitle>
        <DialogContent>
          <DialogContentText id={descriptionId}>{action.description}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" onClick={confirmAction}>
            {action.label}
          </Button>
        </DialogActions>
      </Dialog>
    </Wrapper>
  )
}

export default MeetingStatusActions
