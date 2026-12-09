import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Typography } from '@mui/material'
import { withDocument, withoutDocument } from '../../components/MeetingOverview/meetingDocuments'
import MeetingSummaryCard from '../../components/MeetingSummaryCard/MeetingSummaryCard'
import { fetchMeetings } from '../../services/meetingService'
import { MANAGEMENT_ROLES } from '../../userRoles'
import { HISTORIC_PHASE } from './meetingConfig'
import { groupMeetingsByYear } from './meetingHistoryGroups'

const READING_MAX_WIDTH = 720
const CARD_MIN_WIDTH = 440
const HISTORY_INTRO =
  'Juntas anteriores, de la más reciente a la más antigua, con su documentación. Una junta pasa al histórico automáticamente cuando termina el día de su última convocatoria.'

function YearGroup({ year, meetings, canManageDocuments, onDocumentUploaded, onDocumentDeleted }) {
  return (
    <Box component="section" sx={{ display: 'grid', gap: 1.5 }}>
      <Typography variant="h3" component="h2">
        {`Año ${year}`}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'start',
          gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${CARD_MIN_WIDTH}px), 1fr))`,
        }}
      >
        {meetings.map((meeting) => (
          <MeetingSummaryCard
            key={meeting.id}
            meeting={meeting}
            canManageDocuments={canManageDocuments}
            onDocumentUploaded={onDocumentUploaded}
            onDocumentDeleted={onDocumentDeleted}
          />
        ))}
      </Box>
    </Box>
  )
}

function MeetingHistoryContent({ result, ...groupProps }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando el histórico de juntas" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.meetings.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary">
        Todavía no hay juntas anteriores.
      </Typography>
    )
  }

  return groupMeetingsByYear(result.meetings).map((group) => (
    <YearGroup key={group.year} year={group.year} meetings={group.meetings} {...groupProps} />
  ))
}

function MeetingHistory({ currentUser }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchMeetings(HISTORIC_PHASE)
      .then((meetings) => {
        if (isCurrentRequest) setResult({ meetings, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ meetings: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  const updateMeeting = (meetingId, changeMeeting) =>
    setResult((currentResult) => ({
      ...currentResult,
      meetings: currentResult.meetings.map((meeting) => (meeting.id === meetingId ? changeMeeting(meeting) : meeting)),
    }))

  return (
    <>
      <Typography color="text.secondary" sx={{ maxWidth: READING_MAX_WIDTH }}>
        {HISTORY_INTRO}
      </Typography>
      <MeetingHistoryContent
        result={result}
        canManageDocuments={MANAGEMENT_ROLES.includes(currentUser?.role)}
        onDocumentUploaded={(meetingId, document) => updateMeeting(meetingId, (meeting) => withDocument(meeting, document))}
        onDocumentDeleted={(meetingId, documentId) =>
          updateMeeting(meetingId, (meeting) => withoutDocument(meeting, documentId))
        }
      />
    </>
  )
}

export default MeetingHistory
