import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import PublishOutlined from '@mui/icons-material/PublishOutlined'
import UnpublishedOutlined from '@mui/icons-material/UnpublishedOutlined'
import { updateMeetingStatus } from '../../services/meetingService'
import { MEETING_PHASE, MEETING_STATUS, getMeetingPhase } from './meetingPhase'

const STATUS_ACTIONS = {
  [MEETING_PHASE.DRAFT]: {
    label: 'Publicar',
    newStatus: MEETING_STATUS.PUBLISHED,
    Icon: PublishOutlined,
    title: '¿Publicar la junta?',
    description: 'La junta aparecerá en el anuncio público y en la zona privada de los accionistas.',
  },
  [MEETING_PHASE.CURRENT]: {
    label: 'Despublicar',
    newStatus: MEETING_STATUS.DRAFT,
    Icon: UnpublishedOutlined,
    title: '¿Despublicar la junta?',
    description: 'La junta dejará de verse en el anuncio público y en la zona privada, y volverá a borrador.',
  },
}

function MeetingStatusActions({ meeting, onMeetingChange }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isWorking, setIsWorking] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const action = STATUS_ACTIONS[getMeetingPhase(meeting)]

  if (!action) return null

  const { Icon } = action
  const titleId = `meeting-status-title-${meeting.id}`
  const descriptionId = `meeting-status-description-${meeting.id}`

  const confirmAction = async () => {
    setIsDialogOpen(false)
    setErrorMessage(null)
    setIsWorking(true)
    try {
      onMeetingChange(await updateMeetingStatus(meeting.id, action.newStatus))
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsWorking(false)
    }
  }

  return (
    <Box>
      <Button variant="contained" startIcon={<Icon />} disabled={isWorking} onClick={() => setIsDialogOpen(true)}>
        {action.label}
      </Button>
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
    </Box>
  )
}

export default MeetingStatusActions
