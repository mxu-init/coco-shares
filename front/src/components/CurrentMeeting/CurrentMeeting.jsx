import { Box, Container, Link, Paper, Typography } from '@mui/material'
import DocumentList from '../DocumentList/DocumentList'
import RepresentationFormSection from '../RepresentationFormUpload/RepresentationFormSection'
import { canSendRepresentationForm } from '../RepresentationFormUpload/representationFormRules'
import { formatCallDateTime, formatUploadDate } from './meetingFormatters'

function MeetingSection({ title, children }) {
  return (
    <Paper component="section" variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5 }}>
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

function DocumentItem({ document }) {
  return (
    <Box>
      <Typography>{document.title}</Typography>
      <Typography variant="body2" color="text.secondary">
        {`Subido el ${formatUploadDate(document.uploaded_at)}`}
      </Typography>
    </Box>
  )
}

function DocumentsSection({ documents }) {
  if (documents.length === 0) return <Typography>Todavía no hay documentos.</Typography>

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {documents.map((document) => (
        <DocumentItem key={document.id} document={document} />
      ))}
    </Box>
  )
}

function CurrentMeeting({ meeting, currentUser }) {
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
        <MeetingSection title="Documentación">
          <DocumentList documents={meeting.documents} />
        </MeetingSection>
        <MeetingSection title="Boletín de representación">
          <Typography>
            Si no va a asistir, descargue el boletín en blanco, fírmelo y súbalo en PDF. Solo puede enviar un
            boletín por junta.
          </Typography>
          {canSendRepresentationForm(currentUser) && <RepresentationFormSection meetingId={meeting.id} />}
        </MeetingSection>
      </Box>
    </Container>
  )
}

export default CurrentMeeting