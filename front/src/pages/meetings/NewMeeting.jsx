import { useState } from 'react'
import { Alert, Box, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { EMPTY_MEETING_FORM } from '../../components/MeetingForm/meetingFormData'
import { useMeetingDefaultTexts } from '../../hooks/useMeetingDefaultTexts'
import { createMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX } from './meetingConfig'

const SAVED_MEETING_MESSAGES = {
  draft: 'La junta se ha guardado como borrador',
  published: 'La junta se ha publicado',
}
const DEFAULT_TEXTS_ERROR = 'No se ha podido cargar el texto predeterminado. Puede escribir la información de la junta a mano.'

function NewMeeting() {
  const [savedMeeting, setSavedMeeting] = useState(null)
  const { defaultTexts, isLoading, hasError } = useMeetingDefaultTexts()

  const saveMeeting = async (meetingData) => {
    setSavedMeeting(await createMeeting(meetingData))
  }

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Nueva junta
      </Typography>
      {savedMeeting && (
        <Box sx={{ mb: 3, display: 'grid', gap: 2 }}>
          <Alert severity="success">{SAVED_MEETING_MESSAGES[savedMeeting.status]}</Alert>
          <MeetingStatusActions meeting={savedMeeting} onMeetingChange={setSavedMeeting} />
        </Box>
      )}
      {hasError && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {DEFAULT_TEXTS_ERROR}
        </Alert>
      )}
      {isLoading ? (
        <LinearProgress />
      ) : (
        <MeetingForm
          key={savedMeeting?.id ?? 'new'}
          initialForm={EMPTY_MEETING_FORM}
          announcementTemplate={defaultTexts.announcement}
          onSubmit={saveMeeting}
        />
      )}
    </Box>
  )
}

export default NewMeeting
