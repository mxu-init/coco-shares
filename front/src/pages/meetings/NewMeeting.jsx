import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingDocumentsStep from '../../components/MeetingDocumentsStep/MeetingDocumentsStep'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import MeetingStepper from '../../components/MeetingStepper/MeetingStepper'
import { NEW_MEETING_STEPS } from '../../components/MeetingStepper/meetingSteps'
import { EMPTY_MEETING_FORM } from '../../components/MeetingForm/meetingFormData'
import { useMeetingDefaultTexts } from '../../hooks/useMeetingDefaultTexts'
import { createMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX } from './meetingConfig'

const DOCUMENTS_STEP = NEW_MEETING_STEPS.length - 1
const SAVED_MEETING_MESSAGES = {
  draft: 'La junta se ha guardado como borrador',
  published: 'La junta se ha publicado',
}
const DEFAULT_TEXTS_ERROR = 'No se ha podido cargar el texto predeterminado. Puede escribir la información de la junta a mano.'

function SavedMeetingStep({ meeting, onMeetingChange, onFinish }) {
  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <MeetingStepper activeStep={DOCUMENTS_STEP} steps={NEW_MEETING_STEPS} />
      <Alert severity="success">{SAVED_MEETING_MESSAGES[meeting.status]}</Alert>
      <MeetingDocumentsStep meetingId={meeting.id} />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <MeetingStatusActions meeting={meeting} onMeetingChange={onMeetingChange} />
        <Button variant="outlined" onClick={() => onFinish(meeting)}>
          Finalizar
        </Button>
      </Box>
    </Box>
  )
}

function NewMeeting() {
  const [savedMeeting, setSavedMeeting] = useState(null)
  const { defaultTexts, isLoading, hasError } = useMeetingDefaultTexts()
  const navigate = useNavigate()

  const saveMeeting = async (meetingData) => {
    setSavedMeeting(await createMeeting(meetingData))
  }

  const finish = (meeting) =>
    navigate(MEETINGS_MANAGEMENT_PATH, { state: { successMessage: SAVED_MEETING_MESSAGES[meeting.status] } })

  const renderContent = () => {
    if (savedMeeting) return <SavedMeetingStep meeting={savedMeeting} onMeetingChange={setSavedMeeting} onFinish={finish} />
    if (isLoading) return <LinearProgress />
    return (
      <MeetingForm
        initialForm={EMPTY_MEETING_FORM}
        announcementTemplate={defaultTexts.announcement}
        steps={NEW_MEETING_STEPS}
        onSubmit={saveMeeting}
      />
    )
  }

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Nueva junta
      </Typography>
      {hasError && !savedMeeting && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {DEFAULT_TEXTS_ERROR}
        </Alert>
      )}
      {renderContent()}
    </Box>
  )
}

export default NewMeeting
