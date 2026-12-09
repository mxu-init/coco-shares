import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingDocumentsStep from '../../components/MeetingDocumentsStep/MeetingDocumentsStep'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { DATA_STEP, MEETING_WIZARD_STEPS, SAVE_AND_CONTINUE_LABEL } from '../../components/MeetingStepper/meetingSteps'
import { EMPTY_MEETING_FORM, buildMeetingForm } from '../../components/MeetingForm/meetingFormData'
import { useMeetingDefaultTexts } from '../../hooks/useMeetingDefaultTexts'
import { createMeeting, updateMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX, MEETING_STATUS } from './meetingConfig'

const SAVED_MEETING_MESSAGES = {
  draft: 'La junta se ha guardado como borrador',
  published: 'La junta se ha publicado',
}
const DEFAULT_TEXTS_ERROR = 'No se ha podido cargar el texto predeterminado. Puede escribir la información de la junta a mano.'

function NewMeeting() {
  const [savedMeeting, setSavedMeeting] = useState(null)
  const [documents, setDocuments] = useState([])
  const [isEditingData, setIsEditingData] = useState(false)
  const { defaultTexts, isLoading, hasError } = useMeetingDefaultTexts()
  const navigate = useNavigate()

  const createDraft = async (meetingData) => {
    setSavedMeeting(await createMeeting(meetingData))
  }

  const saveChanges = (meetingId) => async (meetingData) => {
    setSavedMeeting(await updateMeeting(meetingId, meetingData))
    setIsEditingData(false)
  }

  const finish = (meeting) =>
    navigate(MEETINGS_MANAGEMENT_PATH, { state: { successMessage: SAVED_MEETING_MESSAGES[meeting.status] } })

  const renderContent = () => {
    if (savedMeeting && isEditingData) {
      return (
        <MeetingForm
          initialForm={buildMeetingForm(savedMeeting)}
          isEditing
          isTypeLocked={savedMeeting.status === MEETING_STATUS.PUBLISHED}
          steps={MEETING_WIZARD_STEPS}
          initialStep={DATA_STEP}
          submitLabel={SAVE_AND_CONTINUE_LABEL}
          onSubmit={saveChanges(savedMeeting.id)}
        />
      )
    }
    if (savedMeeting) {
      return (
        <MeetingDocumentsStep
          meetingId={savedMeeting.id}
          documents={documents}
          notice={<Alert severity="success">{SAVED_MEETING_MESSAGES[savedMeeting.status]}</Alert>}
          onDocumentsChange={setDocuments}
          onBack={() => setIsEditingData(true)}
        >
          <MeetingStatusActions meeting={savedMeeting} onMeetingChange={setSavedMeeting} />
          <Button variant="outlined" onClick={() => finish(savedMeeting)}>
            Finalizar
          </Button>
        </MeetingDocumentsStep>
      )
    }
    if (isLoading) return <LinearProgress />
    return (
      <MeetingForm
        initialForm={EMPTY_MEETING_FORM}
        announcementTemplate={defaultTexts.announcement}
        steps={MEETING_WIZARD_STEPS}
        onSubmit={createDraft}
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
