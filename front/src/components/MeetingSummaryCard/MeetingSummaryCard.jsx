import { Box, Link, Paper, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { MEETING_BACK_LINKS, buildMeetingLinkState, getMeetingPath } from '../../pages/meetings/meetingConfig'
import { MEETING_TYPE_LABELS, formatLastCallDate } from './meetingSummaryLabels'

function MeetingSummaryCard({ meeting }) {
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
        <Typography variant="body2" color="text.secondary">
          {MEETING_TYPE_LABELS[meeting.type]}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {`Última convocatoria: ${formatLastCallDate(meeting.last_call_at)}`}
        </Typography>
      </Box>
    </Paper>
  )
}

export default MeetingSummaryCard
