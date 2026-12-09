import { useState } from 'react'
import { Box, Button, Chip, Link, Paper, Typography } from '@mui/material'
import EventOutlined from '@mui/icons-material/EventOutlined'
import GavelOutlined from '@mui/icons-material/GavelOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { Link as RouterLink } from 'react-router-dom'
import { MEETING_BACK_LINKS, buildMeetingLinkState, getMeetingPath } from '../../pages/meetings/meetingConfig'
import { formatShortDate } from '../CurrentMeeting/meetingFormatters'
import DocumentList from '../DocumentList/DocumentList'
import DocumentUploadDialog from '../DocumentUploadDialog/DocumentUploadDialog'

const TYPE_CHIPS = {
  ordinary: { label: 'Ordinaria', icon: EventOutlined, bgcolor: 'primary.light', color: 'primary.main' },
  extraordinary: { label: 'Extraordinaria', icon: GavelOutlined, bgcolor: 'secondary.light', color: 'accentText' },
}

function MeetingTypeChip({ type }) {
  const { label, icon: Icon, bgcolor, color } = TYPE_CHIPS[type]

  return (
    <Chip
      size="small"
      label={label}
      icon={<Icon />}
      sx={{ justifySelf: 'start', fontWeight: 600, bgcolor, color, '& .MuiChip-icon': { color } }}
    />
  )
}

function MeetingSummaryCard({ meeting, canManageDocuments = false, onDocumentUploaded, onDocumentDeleted }) {
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)

  return (
    <Paper component="article" variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
      <Box sx={{ display: 'grid', gap: 1, p: 2, pb: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <MeetingTypeChip type={meeting.type} />
          {canManageDocuments && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<UploadFileOutlined />}
              onClick={() => setIsUploadDialogOpen(true)}
            >
              Subir documento
            </Button>
          )}
        </Box>
        <Typography variant="subtitle1" component="h3" sx={{ color: 'primary.main' }}>
          <Link
            component={RouterLink}
            to={getMeetingPath(meeting.id)}
            state={buildMeetingLinkState(MEETING_BACK_LINKS.HISTORY)}
            color="inherit"
            underline="hover"
          >
            {meeting.title}
          </Link>
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {`Celebrada el ${formatShortDate(meeting.last_call_at)}`}
        </Typography>
      </Box>
      <DocumentList
        documents={meeting.documents}
        onDocumentDeleted={canManageDocuments ? (documentId) => onDocumentDeleted(meeting.id, documentId) : undefined}
        isEmbedded
      />
      {isUploadDialogOpen && (
        <DocumentUploadDialog
          meeting={meeting}
          onDocumentUploaded={(document) => onDocumentUploaded(meeting.id, document)}
          onClose={() => setIsUploadDialogOpen(false)}
        />
      )}
    </Paper>
  )
}

export default MeetingSummaryCard
