import { useState } from 'react'
import { Alert, Box, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import { EMPTY_MEETING_FORM } from '../../components/MeetingForm/meetingFormData'
import { useMeetingDefaultTexts } from '../../hooks/useMeetingDefaultTexts'
import { createMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX } from './meetingConfig'

const SAVED_MEETING_MESSAGE = 'La junta se ha guardado como borrador'
const DEFAULT_TEXTS_ERROR = 'No se ha podido cargar el texto predeterminado. Puede escribir la información de la junta a mano.'

function NewMeeting() {
  const [savedMeetingsCount, setSavedMeetingsCount] = useState(0)
  const { defaultTexts, isLoading, hasError } = useMeetingDefaultTexts()

  const saveMeeting = async (meetingData) => {
    await createMeeting(meetingData)
    setSavedMeetingsCount((currentCount) => currentCount + 1)
  }

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Nueva junta
      </Typography>
      {savedMeetingsCount > 0 && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {SAVED_MEETING_MESSAGE}
        </Alert>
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
          key={savedMeetingsCount}
          initialForm={EMPTY_MEETING_FORM}
          announcementTemplate={defaultTexts.announcement}
          onSubmit={saveMeeting}
        />
      )}
    </Box>
  )
}

export default NewMeeting
