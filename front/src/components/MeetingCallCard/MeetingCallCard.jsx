import LocationOnOutlined from '@mui/icons-material/LocationOnOutlined'
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined'
import VideocamOutlined from '@mui/icons-material/VideocamOutlined'
import { Box, Link, Paper, Typography } from '@mui/material'
import {
  formatCallDay,
  formatCallOrdinal,
  formatCallTime,
  getCallDateParts,
} from '../CurrentMeeting/meetingFormatters'

const DATE_BADGE_WIDTH = 64
const NEXT_CALL_DOT_SIZE = 8

function CallDetail({ icon: Icon, children }) {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
      <Icon fontSize="small" sx={{ color: 'grey.500' }} aria-hidden="true" />
      <span>{children}</span>
    </Typography>
  )
}

function OnlineAccess({ onlineUrl }) {
  if (!onlineUrl) return 'El enlace telemático se publicará próximamente'

  return (
    <Link href={onlineUrl} target="_blank" rel="noopener noreferrer">
      Acceder online
    </Link>
  )
}

function MeetingCallCard({ call, isNext, showsOnlineAccess = false }) {
  const { month, day, weekday } = getCallDateParts(call.starts_at)

  return (
    <Paper component="article" variant="outlined" sx={{ p: 2, borderRadius: 1.5, display: 'flex', gap: 2 }}>
      <Box
        aria-hidden="true"
        sx={{
          width: DATE_BADGE_WIDTH,
          flex: 'none',
          py: 1,
          borderRadius: 1,
          bgcolor: isNext ? 'primary.main' : 'primary.light',
          color: isNext ? 'primary.contrastText' : 'primary.main',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Typography variant="overline" component="span">
          {month}
        </Typography>
        <Typography component="span" sx={{ fontSize: '1.5rem', lineHeight: '2rem', fontWeight: 600 }}>
          {day}
        </Typography>
        <Typography variant="caption" component="span">
          {weekday}
        </Typography>
      </Box>
      <Box sx={{ display: 'grid', gap: 0.5, minWidth: 0 }}>
        <Typography
          variant="subtitle1"
          component="h3"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'primary.main' }}
        >
          {isNext && (
            <Box
              component="span"
              aria-hidden="true"
              sx={{ width: NEXT_CALL_DOT_SIZE, height: NEXT_CALL_DOT_SIZE, borderRadius: '50%', bgcolor: 'secondary.main' }}
            />
          )}
          {formatCallOrdinal(call.call_number)}
        </Typography>
        <CallDetail icon={ScheduleOutlined}>
          <Box component="strong" sx={{ color: 'text.primary', fontWeight: 600 }}>
            {formatCallDay(call.starts_at)}
          </Box>
          {`, ${formatCallTime(call.starts_at)}`}
        </CallDetail>
        {call.location && <CallDetail icon={LocationOnOutlined}>{call.location}</CallDetail>}
        {showsOnlineAccess && (
          <CallDetail icon={VideocamOutlined}>
            <OnlineAccess onlineUrl={call.online_url} />
          </CallDetail>
        )}
      </Box>
    </Paper>
  )
}

export default MeetingCallCard
