import { useEffect, useState } from 'react'
import { Alert, Box, Chip, CircularProgress, Typography } from '@mui/material'
import { fetchMyRepresentationForm } from '../../services/representationFormService'
import RepresentationFormUpload from './RepresentationFormUpload'
import { getRepresentationFormView } from './representationFormStatus'

function RepresentationFormSection({ meetingId }) {
  const [result, setResult] = useState(null)
  const [statusVersion, setStatusVersion] = useState(0)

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
    return <CircularProgress size={24} aria-label="Cargando el estado del boletín" sx={{ mt: 2 }} />
  }

  if (result.errorMessage) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        {result.errorMessage}
      </Alert>
    )
  }

  const { representationForm } = result
  const view = getRepresentationFormView(representationForm)

  return (
    <Box sx={{ display: 'grid', gap: 2, mt: 2 }}>
      <Chip label={view.label} color={view.color} sx={{ justifySelf: 'start' }} />
      <Typography>{view.message}</Typography>
      {representationForm.can_submit && (
        <RepresentationFormUpload
          meetingId={meetingId}
          submitLabel={view.submitLabel}
          onSent={handleSent}
          onSendFailed={reloadStatus}
        />
      )}
    </Box>
  )
}

export default RepresentationFormSection
