import { useEffect, useState } from 'react'
import { Alert } from '@mui/material'
import { fetchReceivedRepresentationForms } from '../../services/representationFormService'
import { RECEIVED_FORMS_TEXT_BUILDERS } from './receivedFormsWarningTexts'

function ReceivedFormsWarning({ meetingId, action }) {
  const [formCount, setFormCount] = useState(0)

  useEffect(() => {
    let ignore = false
    fetchReceivedRepresentationForms(meetingId)
      .then((forms) => {
        if (!ignore) setFormCount(forms.length)
      })
      .catch(() => {
        if (!ignore) setFormCount(0)
      })
    return () => {
      ignore = true
    }
  }, [meetingId])

  if (formCount === 0) return null

  return (
    <Alert severity="warning" sx={{ mt: 2 }}>
      {RECEIVED_FORMS_TEXT_BUILDERS[action](formCount)}
    </Alert>
  )
}

export default ReceivedFormsWarning
