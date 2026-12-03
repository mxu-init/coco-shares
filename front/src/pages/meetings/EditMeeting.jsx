import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, Box, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import { buildMeetingForm } from '../../components/MeetingForm/meetingFormData'
import { fetchMeeting, updateMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX, MEETING_PHASES } from './meetingConfig'

const MEETING_NOT_FOUND_MESSAGE = 'La junta que busca no existe o ya no está disponible.'
const HISTORIC_MEETING_MESSAGE = 'Las juntas históricas no se pueden editar. Puede añadir documentos desde su ficha.'
const SAVED_CHANGES_MESSAGE = 'Los cambios se han guardado'

function EditMeetingContent({ isLoading, result, savedVersion, onSubmit }) {
  if (isLoading) return <LinearProgress aria-label="Cargando la junta" />
  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (!result.meeting) return <Alert severity="warning">{MEETING_NOT_FOUND_MESSAGE}</Alert>
  if (result.meeting.phase === MEETING_PHASES.HISTORIC) return <Alert severity="info">{HISTORIC_MEETING_MESSAGE}</Alert>

  return (
    <MeetingForm
      key={savedVersion}
      initialForm={buildMeetingForm(result.meeting)}
      isEditing
      isTypeLocked={result.meeting.phase === MEETING_PHASES.CURRENT}
      onSubmit={onSubmit}
    />
  )
}

function EditMeeting() {
  const { meetingId } = useParams()
  const [result, setResult] = useState(null)
  const [savedVersion, setSavedVersion] = useState(0)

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
  }, [meetingId])

  const saveMeeting = async (meetingData) => {
    const updatedMeeting = await updateMeeting(meetingId, meetingData)
    setResult((currentResult) => ({ ...currentResult, meeting: { ...currentResult.meeting, ...updatedMeeting } }))
    setSavedVersion((version) => version + 1)
  }

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Editar junta
      </Typography>
      {savedVersion > 0 && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {SAVED_CHANGES_MESSAGE}
        </Alert>
      )}
      <EditMeetingContent
        isLoading={result?.meetingId !== meetingId}
        result={result}
        savedVersion={savedVersion}
        onSubmit={saveMeeting}
      />
    </Box>
  )
}

export default EditMeeting
