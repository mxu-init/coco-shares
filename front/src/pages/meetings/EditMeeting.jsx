import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, LinearProgress, Typography } from '@mui/material'
import BackButton from '../../components/BackButton/BackButton'
import MeetingForm from '../../components/MeetingForm/MeetingForm'
import { buildMeetingForm } from '../../components/MeetingForm/meetingFormData'
import { fetchMeeting, updateMeeting } from '../../services/meetingService'
import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'
import { MEETING_PAGE_SX, MEETING_PHASES } from './meetingConfig'

const MEETING_NOT_FOUND_MESSAGE = 'La junta que busca no existe o ya no está disponible.'
const HISTORIC_MEETING_MESSAGE = 'Las juntas históricas no se pueden editar. Puede añadir documentos desde su ficha.'

function EditMeetingContent({ isLoading, result, onSubmit }) {
  if (isLoading) return <LinearProgress aria-label="Cargando la junta" />
  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (!result.meeting) return <Alert severity="warning">{MEETING_NOT_FOUND_MESSAGE}</Alert>
  if (result.meeting.phase === MEETING_PHASES.HISTORIC) return <Alert severity="info">{HISTORIC_MEETING_MESSAGE}</Alert>

  return (
    <MeetingForm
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
  const navigate = useNavigate()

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
    await updateMeeting(meetingId, meetingData)
    navigate(MEETINGS_MANAGEMENT_PATH)
  }

  return (
    <Box sx={MEETING_PAGE_SX}>
      <BackButton to={MEETINGS_MANAGEMENT_PATH} label="Volver a juntas" />
      <Typography variant="h3" component="h2" sx={{ mb: 3 }}>
        Editar junta
      </Typography>
      <EditMeetingContent
        isLoading={result?.meetingId !== meetingId}
        result={result}
        onSubmit={saveMeeting}
      />
    </Box>
  )
}

export default EditMeeting
