import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingDocumentsStep from '../../components/MeetingDocumentsStep/MeetingDocumentsStep'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { buildMeetingForm, isSameMeetingForm } from '../../components/MeetingForm/meetingFormData'
import { CALLS_STEP, DATA_STEP, MEETING_WIZARD_STEPS, SAVE_AND_CONTINUE_LABEL } from '../../components/MeetingStepper/meetingSteps'
import { fetchMeeting, updateMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX, MEETING_PHASES, MEETING_SAVED_MESSAGE, MEETING_STATUS_CHANGED_MESSAGES } from './meetingConfig'

const MEETING_NOT_FOUND_MESSAGE = 'La junta que busca no existe o ya no está disponible.'
const HISTORIC_MEETING_MESSAGE = 'Las juntas históricas no se pueden editar. Puede añadir documentos desde su ficha.'
const UNSAVED_CHANGES_HINT = 'Guarde los cambios antes de publicar o despublicar la junta.'

function MeetingEditor({ meeting, onSubmit, onStatusChange, onFinish }) {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isOnDocumentsStep, setIsOnDocumentsStep] = useState(false)
  const [formStep, setFormStep] = useState(CALLS_STEP)
  const [documents, setDocuments] = useState(meeting.documents)
  const savedForm = buildMeetingForm(meeting)

  const saveAndContinue = async (meetingData) => {
    await onSubmit(meetingData)
    setHasUnsavedChanges(false)
    setIsOnDocumentsStep(true)
  }

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Box>
        <MeetingStatusActions meeting={meeting} onMeetingChange={onStatusChange} isDisabled={hasUnsavedChanges} />
        {hasUnsavedChanges && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {UNSAVED_CHANGES_HINT}
          </Typography>
        )}
      </Box>
      {isOnDocumentsStep ? (
        <MeetingDocumentsStep
          meetingId={meeting.id}
          documents={documents}
          onDocumentsChange={setDocuments}
          onBack={() => {
            setFormStep(DATA_STEP)
            setIsOnDocumentsStep(false)
          }}
        >
          <Button variant="contained" onClick={onFinish}>
            Finalizar
          </Button>
        </MeetingDocumentsStep>
      ) : (
        <MeetingForm
          initialForm={savedForm}
          isEditing
          isTypeLocked={meeting.phase === MEETING_PHASES.CURRENT}
          steps={MEETING_WIZARD_STEPS}
          initialStep={formStep}
          submitLabel={SAVE_AND_CONTINUE_LABEL}
          onSubmit={saveAndContinue}
          onFormChange={(form) => setHasUnsavedChanges(!isSameMeetingForm(form, savedForm))}
        />
      )}
    </Box>
  )
}

function EditMeetingContent({ isLoading, result, ...editorProps }) {
  if (isLoading) return <LinearProgress aria-label="Cargando la junta" />
  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (!result.meeting) return <Alert severity="warning">{MEETING_NOT_FOUND_MESSAGE}</Alert>
  if (result.meeting.phase === MEETING_PHASES.HISTORIC) return <Alert severity="info">{HISTORIC_MEETING_MESSAGE}</Alert>

  return <MeetingEditor meeting={result.meeting} {...editorProps} />
}

function EditMeeting() {
  const { meetingId } = useParams()
  const [result, setResult] = useState(null)
  const navigate = useNavigate()
  const [reloadVersion, setReloadVersion] = useState(0)
  const [statusMessage, setStatusMessage] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeeting(meetingId)
      .then((meeting) => {
        if (isCurrentRequest) setResult({ meetingId, meeting, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meetingId, meeting: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [meetingId, reloadVersion])

  const changeMeetingStatus = (updatedMeeting) => {
    setStatusMessage(MEETING_STATUS_CHANGED_MESSAGES[updatedMeeting.status])
    setReloadVersion((version) => version + 1)
  }

  const saveMeeting = async (meetingData) => {
    await updateMeeting(meetingId, meetingData)
    setStatusMessage(null)
    setReloadVersion((version) => version + 1)
  }

  const finish = () => navigate(MEETINGS_MANAGEMENT_PATH, { state: { successMessage: MEETING_SAVED_MESSAGE } })

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Editar junta
      </Typography>
      {statusMessage && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {statusMessage}
        </Alert>
      )}
      <EditMeetingContent
        isLoading={result?.meetingId !== meetingId}
        result={result}
        onSubmit={saveMeeting}
        onStatusChange={changeMeetingStatus}
        onFinish={finish}
      />
    </Box>
  )
}

export default EditMeeting
