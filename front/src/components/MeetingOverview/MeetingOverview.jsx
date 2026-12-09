import { useState } from 'react'
import { Box, Button, Paper, Typography } from '@mui/material'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import DocumentList from '../DocumentList/DocumentList'
import DocumentUploadDialog from '../DocumentUploadDialog/DocumentUploadDialog'
import MeetingCallCard from '../MeetingCallCard/MeetingCallCard'
import MeetingSection from '../MeetingSection/MeetingSection'
import ReceivedRepresentationForms, {
  RECEIVED_FORMS_TITLE,
} from '../ReceivedRepresentationForms/ReceivedRepresentationForms'
import RepresentationFormInstructions from '../RepresentationFormInstructions/RepresentationFormInstructions'
import { MEETING_DOCUMENTS_SECTION_ID } from '../RepresentationFormInstructions/meetingDocumentsSection'
import RepresentationFormSection from '../RepresentationFormUpload/RepresentationFormSection'
import {
  canSendRepresentationForm,
  canViewReceivedRepresentationForms,
} from '../RepresentationFormUpload/representationFormRules'
import { findNextCall } from '../CurrentMeeting/meetingFormatters'
import { MEETING_PHASES } from '../../pages/meetings/meetingConfig'
import { MANAGEMENT_ROLES } from '../../userRoles'

const READING_MAX_WIDTH = 720
const COLUMN_GAP = { xs: 3, md: 4 }
const CARD_SX = { p: { xs: 2, md: 3 }, borderRadius: 1.5 }
const NO_CALLS_MESSAGE = 'Esta junta no tiene convocatorias.'

function TextCard({ text, isMuted = false }) {
  return (
    <Paper variant="outlined" sx={CARD_SX}>
      <Typography
        color={isMuted ? 'text.secondary' : 'text.primary'}
        sx={{ whiteSpace: 'pre-line', maxWidth: READING_MAX_WIDTH }}
      >
        {text}
      </Typography>
    </Paper>
  )
}

function UploadDocumentButton({ onClick }) {
  return (
    <Button variant="outlined" size="small" startIcon={<UploadFileOutlined />} onClick={onClick}>
      Subir documento
    </Button>
  )
}

function MeetingCalls({ calls, isHistoric }) {
  if (calls.length === 0) return <Typography color="text.secondary">{NO_CALLS_MESSAGE}</Typography>

  const nextCall = isHistoric ? null : findNextCall(calls)

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {calls.map((call) => (
        <MeetingCallCard
          key={call.call_number}
          call={call}
          isNext={call === nextCall}
          showsOnlineAccess={!isHistoric}
        />
      ))}
    </Box>
  )
}

function MeetingInformation({ meeting, isHistoric }) {
  return (
    <Box sx={{ display: 'grid', gap: COLUMN_GAP, alignContent: 'start' }}>
      <MeetingSection title="Convocatorias">
        <MeetingCalls calls={meeting.calls} isHistoric={isHistoric} />
      </MeetingSection>
      <MeetingSection title="Anuncio de convocatoria">
        <TextCard text={meeting.announcement} />
      </MeetingSection>
      <MeetingSection title="Marco legal">
        <TextCard text={meeting.legal_terms} isMuted />
      </MeetingSection>
    </Box>
  )
}

function RepresentationFormCard({ meeting, currentUser }) {
  const canSubmit = canSendRepresentationForm(currentUser)

  return (
    <MeetingSection title="Boletín de representación">
      <Paper variant="outlined" sx={CARD_SX}>
        <RepresentationFormInstructions canSubmit={canSubmit} hasDocuments={meeting.documents.length > 0} />
        {canSubmit && <RepresentationFormSection meetingId={meeting.id} />}
      </Paper>
    </MeetingSection>
  )
}

function MeetingOverview({ meeting, phase, currentUser, onDocumentUploaded, onDocumentDeleted }) {
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const canManageDocuments = MANAGEMENT_ROLES.includes(currentUser?.role)
  const isCurrent = phase === MEETING_PHASES.CURRENT
  const showsReceivedForms = phase !== MEETING_PHASES.DRAFT && canViewReceivedRepresentationForms(currentUser)

  return (
    <Box
      sx={{
        display: 'grid',
        gap: COLUMN_GAP,
        gridTemplateColumns: { md: 'minmax(0, 1.6fr) minmax(0, 1fr)' },
        alignItems: 'start',
      }}
    >
      <MeetingInformation meeting={meeting} isHistoric={phase === MEETING_PHASES.HISTORIC} />
      <Box sx={{ display: 'grid', gap: COLUMN_GAP, alignContent: 'start' }}>
        <MeetingSection
          id={MEETING_DOCUMENTS_SECTION_ID}
          title="Documentación"
          action={canManageDocuments && <UploadDocumentButton onClick={() => setIsUploadDialogOpen(true)} />}
        >
          <DocumentList
            documents={meeting.documents}
            onDocumentDeleted={canManageDocuments ? onDocumentDeleted : undefined}
          />
        </MeetingSection>
        {isCurrent && <RepresentationFormCard meeting={meeting} currentUser={currentUser} />}
        {showsReceivedForms && (
          <MeetingSection title={RECEIVED_FORMS_TITLE}>
            <ReceivedRepresentationForms meetingId={meeting.id} />
          </MeetingSection>
        )}
      </Box>
      {isUploadDialogOpen && (
        <DocumentUploadDialog
          meeting={meeting}
          onDocumentUploaded={onDocumentUploaded}
          onClose={() => setIsUploadDialogOpen(false)}
        />
      )}
    </Box>
  )
}

export default MeetingOverview
