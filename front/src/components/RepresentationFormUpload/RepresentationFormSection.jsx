import { useEffect, useState } from 'react'
import { Alert, AlertTitle, Box, Button, Chip, CircularProgress, Typography } from '@mui/material'
import { fetchMyRepresentationForm } from '../../services/representationFormService'
import RepresentationFormUpload from './RepresentationFormUpload'
import { REPRESENTATION_FORM_CHIPS } from './representationFormChips'
import {
  REPRESENTATION_FORM_STATES,
  getRepresentationFormState,
  getRepresentationFormView,
} from './representationFormStatus'

function SentNotice({ message }) {
  return (
    <>
      <Alert severity="success">
        <AlertTitle>Su boletín se ha enviado</AlertTitle>
        {message}
      </Alert>
      <Button variant="contained" fullWidth disabled>
        Enviar boletín
      </Button>
      <Typography variant="caption" color="text.secondary">
        Ya envió su boletín para esta junta.
      </Typography>
    </>
  )
}

function RepresentationFormSection({ meetingId }) {
  const [result, setResult] = useState(null)
  const [statusVersion, setStatusVersion] = useState(0)
  const [hasSelectedFile, setHasSelectedFile] = useState(false)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMyRepresentationForm(meetingId)
      .then((representationForm) => {
        if (isCurrentRequest) setResult({ representationForm, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ representationForm: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [meetingId, statusVersion])

  const reloadStatus = () => setStatusVersion((version) => version + 1)

  const handleSent = (sentForm) => {
    setHasSelectedFile(false)
    setResult((currentResult) => ({
      representationForm: {
        ...currentResult.representationForm,
        status: sentForm.status,
        sent_at: sentForm.sent_at,
        can_submit: false,
      },
      errorMessage: null,
    }))
  }

  if (result === null) {
    return <CircularProgress size={24} aria-label="Cargando el estado del boletín" />
  }

  if (result.errorMessage) {
    return (
      <Alert severity="error">
        {result.errorMessage}
      </Alert>
    )
  }

  const { representationForm } = result
  const view = getRepresentationFormView(representationForm)
  const state = getRepresentationFormState(representationForm, hasSelectedFile)
  const chip = REPRESENTATION_FORM_CHIPS[state]
  const isSent = state === REPRESENTATION_FORM_STATES.SENT

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Chip icon={<chip.Icon />} label={chip.label} color={chip.color} sx={{ justifySelf: 'start' }} />
      {isSent ? <SentNotice message={view.message} /> : <Typography variant="body2">{view.message}</Typography>}
      {representationForm.can_submit && !isSent && (
        <RepresentationFormUpload
          meetingId={meetingId}
          submitLabel={view.submitLabel}
          onFileSelected={(file) => setHasSelectedFile(Boolean(file))}
          onSent={handleSent}
          onSendFailed={reloadStatus}
        />
      )}
    </Box>
  )
}

export default RepresentationFormSection
