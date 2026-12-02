import { Box, Chip, Paper, Typography } from '@mui/material'
import DeleteDocumentAction from '../DeleteDocumentAction/DeleteDocumentAction'
import { formatCallDateTime, formatUploadDate } from '../CurrentMeeting/meetingFormatters'
import { PHASE_LABELS } from '../MeetingSummaryCard/meetingSummaryLabels'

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

function CallsSection({ calls }) {
  if (calls.length === 0) return <Typography>Esta junta no tiene convocatorias.</Typography>

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {calls.map((call) => (
        <Box key={call.call_number}>
          <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
            {`${call.call_number}.ª convocatoria`}
          </Typography>
          <Typography>{formatCallDateTime(call.starts_at)}</Typography>
          {call.location && <Typography>{call.location}</Typography>}
        </Box>
      ))}
    </Box>
  )
}

function DocumentsSection({ documents, onDocumentDeleted }) {
  if (documents.length === 0) return <Typography>Esta junta no tiene documentos.</Typography>

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      {documents.map((document) => (
        <Box
          key={document.id}
          sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
        >
          <Box>
            <Typography>{document.title}</Typography>
            <Typography variant="body2" color="text.secondary">
              {`Subido el ${formatUploadDate(document.uploaded_at)}`}
            </Typography>
          </Box>
          {onDocumentDeleted && <DeleteDocumentAction document={document} onDeleted={onDocumentDeleted} />}
        </Box>
      ))}
    </Box>
  )
}

function MeetingDetails({ meeting, onDocumentDeleted }) {
  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Typography variant="h1">{meeting.title}</Typography>
        <Chip label={PHASE_LABELS[meeting.phase]} size="small" />
      </Box>
      <MeetingSection title="Convocatorias">
        <CallsSection calls={meeting.calls} />
      </MeetingSection>
      <MeetingSection title="Anuncio de convocatoria">
        <Typography sx={{ whiteSpace: 'pre-line' }}>{meeting.announcement}</Typography>
      </MeetingSection>
      <MeetingSection title="Marco legal">
        <Typography sx={{ whiteSpace: 'pre-line' }}>{meeting.legal_terms}</Typography>
      </MeetingSection>
      <MeetingSection title="Documentación">
        <DocumentsSection documents={meeting.documents} onDocumentDeleted={onDocumentDeleted} />
      </MeetingSection>
    </Box>
  )
}

export default MeetingDetails
