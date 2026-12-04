import { Box, Container, Link, Paper, Typography } from '@mui/material'
import DocumentList from '../DocumentList/DocumentList'
import RepresentationFormInstructions from '../RepresentationFormInstructions/RepresentationFormInstructions'
import { MEETING_DOCUMENTS_SECTION_ID } from '../RepresentationFormInstructions/meetingDocumentsSection'
import RepresentationFormSection from '../RepresentationFormUpload/RepresentationFormSection'
import { canSendRepresentationForm } from '../RepresentationFormUpload/representationFormRules'
import { formatCallDateTime } from './meetingFormatters'

function MeetingSection({ id, title, children }) {
  return (
    <Paper
      id={id}
      component="section"
      variant="outlined"
      sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5, scrollMarginTop: { xs: 72, md: 80 } }}
    >
      <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Paper>
  )
}

function OnlineAccess({ onlineUrl }) {
  if (!onlineUrl) {
    return (
      <Typography color="text.secondary">El enlace telemático se publicará próximamente</Typography>
    )
  }

  return (
    <Link href={onlineUrl} target="_blank" rel="noopener noreferrer">
      Acceder online
    </Link>
  )
}

function MeetingCallItem({ call }) {
  return (
    <Box>
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
        {`${call.call_number}.ª convocatoria`}
      </Typography>
      <Typography>{formatCallDateTime(call.starts_at)}</Typography>
      {call.location && <Typography>{call.location}</Typography>}
      <OnlineAccess onlineUrl={call.online_url} />
    </Box>
  )
}

function CurrentMeeting({ meeting, currentUser }) {
  const canSubmit = canSendRepresentationForm(currentUser)

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
      <Typography variant="h1" sx={{ mb: { xs: 3, md: 4 } }}>
        {meeting.title}
      </Typography>
      <Box sx={{ display: 'grid', gap: 3 }}>
        <MeetingSection title="Convocatorias">
          <Box sx={{ display: 'grid', gap: 2 }}>
            {meeting.calls.map((call) => (
              <MeetingCallItem key={call.call_number} call={call} />
            ))}
          </Box>
        </MeetingSection>
        <MeetingSection title="Anuncio de convocatoria">
          <Typography sx={{ whiteSpace: 'pre-line' }}>{meeting.announcement}</Typography>
        </MeetingSection>
        <MeetingSection title="Marco legal">
          <Typography sx={{ whiteSpace: 'pre-line' }}>{meeting.legal_terms}</Typography>
        </MeetingSection>
        <MeetingSection id={MEETING_DOCUMENTS_SECTION_ID} title="Documentación">
          <DocumentList documents={meeting.documents} />
        </MeetingSection>
        <MeetingSection title="Boletín de representación">
          <RepresentationFormInstructions canSubmit={canSubmit} hasDocuments={meeting.documents.length > 0} />
          {canSubmit && <RepresentationFormSection meetingId={meeting.id} />}
        </MeetingSection>
      </Box>
    </Container>
  )
}

export default CurrentMeeting