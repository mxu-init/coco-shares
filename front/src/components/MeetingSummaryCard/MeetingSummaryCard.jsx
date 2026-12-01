import { Box, Chip, Link, Paper, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { getMeetingPath } from '../../pages/meetings/meetingConfig'
import { MEETING_TYPE_LABELS, PHASE_LABELS, formatLastCallDate } from './meetingSummaryLabels'

function MeetingSummaryCard({ meeting, showPhase = false }) {
  return (
    <Paper
      component="article"
      variant="outlined"
      sx={{
        p: { xs: 2, md: 3 },
        borderRadius: 1.5,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Box sx={{ display: 'grid', gap: 0.5 }}>
        <Typography variant="h3" component="h2">
          <Link component={RouterLink} to={getMeetingPath(meeting.id)} color="inherit" underline="hover">
            {meeting.title}
          </Link>
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {MEETING_TYPE_LABELS[meeting.type]}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {`Última convocatoria: ${formatLastCallDate(meeting.last_call_at)}`}
        </Typography>
      </Box>
      {showPhase && <Chip label={PHASE_LABELS[meeting.phase]} size="small" />}
    </Paper>
  )
}

export default MeetingSummaryCard
