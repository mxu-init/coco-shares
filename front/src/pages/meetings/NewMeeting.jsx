import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingDocumentsStep from '../../components/MeetingDocumentsStep/MeetingDocumentsStep'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import MeetingReviewStep from '../../components/MeetingReviewStep/MeetingReviewStep'
import { DATA_STEP, MEETING_WIZARD_STEPS, SAVE_AND_CONTINUE_LABEL } from '../../components/MeetingStepper/meetingSteps'
import { EMPTY_MEETING_FORM, buildMeetingForm } from '../../components/MeetingForm/meetingFormData'
import { useMeetingDefaultTexts } from '../../hooks/useMeetingDefaultTexts'
import { createMeeting, updateMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX, MEETING_STATUS_CHANGED_MESSAGES } from './meetingConfig'
import { WIZARD_STAGES } from './meetingWizardStages'

const DRAFT_SAVED_MESSAGE = 'La junta se ha guardado como borrador'
const DEFAULT_TEXTS_ERROR = 'No se ha podido cargar el texto predeterminado. Puede escribir la información de la junta a mano.'

function NewMeeting() {
  const [savedMeeting, setSavedMeeting] = useState(null)
  const [documents, setDocuments] = useState([])
  const [stage, setStage] = useState(WIZARD_STAGES.FORM)
  const { defaultTexts, isLoading, hasError } = useMeetingDefaultTexts()
  const navigate = useNavigate()

  const saveData = async (meetingData) => {
    const meeting = await (savedMeeting ? updateMeeting(savedMeeting.id, meetingData) : createMeeting(meetingData))
    setSavedMeeting(meeting)
    setDocuments(meeting.documents)
    setStage(WIZARD_STAGES.DOCUMENTS)
  }

  const goToManagement = (successMessage) => navigate(MEETINGS_MANAGEMENT_PATH, { state: { successMessage } })

  const renderContent = () => {
    if (stage === WIZARD_STAGES.REVIEW) {
      return (
        <MeetingReviewStep
          meeting={{ ...savedMeeting, documents }}
          onBack={() => setStage(WIZARD_STAGES.DOCUMENTS)}
          onFinish={() => goToManagement(DRAFT_SAVED_MESSAGE)}
          onPublished={(meeting) => goToManagement(MEETING_STATUS_CHANGED_MESSAGES[meeting.status])}
        />
      )
    }
    if (stage === WIZARD_STAGES.DOCUMENTS) {
      return (
        <MeetingDocumentsStep
          meetingId={savedMeeting.id}
          documents={documents}
          notice={<Alert severity="success">{DRAFT_SAVED_MESSAGE}</Alert>}
          onDocumentsChange={setDocuments}
          onBack={() => setStage(WIZARD_STAGES.FORM)}
        >
          <Button variant="contained" onClick={() => setStage(WIZARD_STAGES.REVIEW)}>
            Siguiente
          </Button>
        </MeetingDocumentsStep>
      )
    }
    if (savedMeeting) {
      return (
        <MeetingForm
          initialForm={buildMeetingForm(savedMeeting)}
          announcementTemplate={defaultTexts.announcement}
          isEditing
          steps={MEETING_WIZARD_STEPS}
          initialStep={DATA_STEP}
          submitLabel={SAVE_AND_CONTINUE_LABEL}
          onSubmit={saveData}
        />
      )
    }
    if (isLoading) return <LinearProgress />
    return (
      <MeetingForm
        initialForm={EMPTY_MEETING_FORM}
        announcementTemplate={defaultTexts.announcement}
        steps={MEETING_WIZARD_STEPS}
        onSubmit={saveData}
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
