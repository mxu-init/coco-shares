import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingDocumentsStep from '../../components/MeetingDocumentsStep/MeetingDocumentsStep'
import NextStepButton from '../../components/NextStepButton/NextStepButton'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import MeetingNoticeEmailStep from '../../components/MeetingNoticeEmailStep/MeetingNoticeEmailStep'
import MeetingReviewStep from '../../components/MeetingReviewStep/MeetingReviewStep'
import { buildDefaultNoticeEmail } from '../../components/MeetingNoticeEmail/meetingNoticeEmail'
import MeetingStatusActions from '../../components/MeetingStatusActions/MeetingStatusActions'
import { buildMeetingForm, isSameMeetingForm } from '../../components/MeetingForm/meetingFormData'
import { CALLS_STEP, DATA_STEP, MEETING_WIZARD_STEPS, SAVE_AND_CONTINUE_LABEL } from '../../components/MeetingStepper/meetingSteps'
import { useMeetingDefaultTexts } from '../../hooks/useMeetingDefaultTexts'
import { fetchMeeting, updateMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { WIZARD_STAGES } from './meetingWizardStages'
import { MEETING_PAGE_SX, MEETING_PHASES, MEETING_SAVED_MESSAGE } from './meetingConfig'
import { buildStatusChangeFeedback } from './meetingStatusFeedback'

const MEETING_NOT_FOUND_MESSAGE = 'La junta que busca no existe o ya no está disponible.'
const HISTORIC_MEETING_MESSAGE = 'Las juntas históricas no se pueden editar. Puede añadir documentos desde su ficha.'
const UNSAVED_CHANGES_HINT = 'Guarde los cambios antes de publicar o despublicar la junta.'

function MeetingEditor({ meeting, onSubmit, onStatusChange, onFinish, onPublished }) {
  const { defaultTexts } = useMeetingDefaultTexts()
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [stage, setStage] = useState(WIZARD_STAGES.FORM)
  const [formStep, setFormStep] = useState(CALLS_STEP)
  const [documents, setDocuments] = useState(meeting.documents)
  const [noticeEmail, setNoticeEmail] = useState(null)
  const savedForm = buildMeetingForm(meeting)

  const saveAndContinue = async (meetingData) => {
    await onSubmit(meetingData)
    setHasUnsavedChanges(false)
    setNoticeEmail(null)
    setStage(WIZARD_STAGES.DOCUMENTS)
  }

  const goToNoticeEmail = () => {
    setNoticeEmail((currentNoticeEmail) => currentNoticeEmail ?? buildDefaultNoticeEmail(meeting))
    setStage(WIZARD_STAGES.NOTICE_EMAIL)
  }

  const backToForm = () => {
    setFormStep(DATA_STEP)
    setStage(WIZARD_STAGES.FORM)
  }

  const renderStage = () => {
    if (stage === WIZARD_STAGES.REVIEW) {
      return (
        <MeetingReviewStep
          meeting={{ ...meeting, documents }}
          noticeEmail={noticeEmail}
          onBack={() => setStage(WIZARD_STAGES.NOTICE_EMAIL)}
          onFinish={onFinish}
          onPublished={onPublished}
        />
      )
    }
    if (stage === WIZARD_STAGES.NOTICE_EMAIL) {
      return (
        <MeetingNoticeEmailStep
          meeting={meeting}
          noticeEmail={noticeEmail}
          onNoticeEmailChange={setNoticeEmail}
          onBack={() => setStage(WIZARD_STAGES.DOCUMENTS)}
          onNext={() => setStage(WIZARD_STAGES.REVIEW)}
        />
      )
    }
    if (stage === WIZARD_STAGES.DOCUMENTS) {
      return (
        <MeetingDocumentsStep meetingId={meeting.id} documents={documents} onDocumentsChange={setDocuments} onBack={backToForm}>
          <NextStepButton onClick={goToNoticeEmail} />
        </MeetingDocumentsStep>
      )
    }
    return (
      <MeetingForm
        initialForm={savedForm}
        announcementTemplate={defaultTexts.announcement}
        isEditing
        isTypeLocked={meeting.phase === MEETING_PHASES.CURRENT}
        steps={MEETING_WIZARD_STEPS}
        initialStep={formStep}
        submitLabel={SAVE_AND_CONTINUE_LABEL}
        cancelPath={MEETINGS_MANAGEMENT_PATH}
        onSubmit={saveAndContinue}
        onFormChange={(form) => setHasUnsavedChanges(!isSameMeetingForm(form, savedForm))}
      />
    )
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
      {renderStage()}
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
  const [statusFeedback, setStatusFeedback] = useState(null)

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
    setStatusFeedback(buildStatusChangeFeedback(updatedMeeting))
    setReloadVersion((version) => version + 1)
  }

  const saveMeeting = async (meetingData) => {
    await updateMeeting(meetingId, meetingData)
    setStatusFeedback(null)
    setReloadVersion((version) => version + 1)
  }

  const goToManagement = (feedback) => navigate(MEETINGS_MANAGEMENT_PATH, { state: { feedback } })

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Editar junta
      </Typography>
      {statusFeedback && (
        <Alert severity={statusFeedback.severity} sx={{ mb: 3 }}>
          {statusFeedback.message}
        </Alert>
      )}
      <EditMeetingContent
        isLoading={result?.meetingId !== meetingId}
        result={result}
        onSubmit={saveMeeting}
        onStatusChange={changeMeetingStatus}
        onFinish={() => goToManagement({ severity: 'success', message: MEETING_SAVED_MESSAGE })}
        onPublished={(meeting) => goToManagement(buildStatusChangeFeedback(meeting))}
      />
    </Box>
  )
}

export default EditMeeting
