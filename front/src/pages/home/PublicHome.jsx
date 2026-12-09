import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Container } from '@mui/material'
import MeetingAnnouncement from '../../components/MeetingAnnouncement/MeetingAnnouncement'
import NoMeetingAnnouncement from '../../components/NoMeetingAnnouncement/NoMeetingAnnouncement'
import { fetchNoActiveMeetingText, fetchPublicMeeting } from '../../services/meetingService'

const loadPublicHome = async () => {
  const { meeting } = await fetchPublicMeeting()
  if (meeting) return { meeting, noMeetingText: null }
  return { meeting: null, noMeetingText: await fetchNoActiveMeetingText() }
}

function PublicHomeContent({ result }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando el anuncio" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (result.meeting === null) return <NoMeetingAnnouncement text={result.noMeetingText} />
  return <MeetingAnnouncement meeting={result.meeting} />
}

function PublicHome() {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    loadPublicHome()
      .then((publicHome) => {
        if (isCurrentRequest) setResult({ ...publicHome, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meeting: null, noMeetingText: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, display: 'grid', gap: { xs: 3, md: 4 } }}>
      <PublicHomeContent result={result} />
    </Container>
  )
}

export default PublicHome
