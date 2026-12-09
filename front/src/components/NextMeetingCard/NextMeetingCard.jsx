import { Box, Paper, Typography } from '@mui/material'
import {
  findNextCall,
  formatCallDay,
  formatCallOrdinal,
  formatCallTime,
  getDaysUntil,
} from '../CurrentMeeting/meetingFormatters'

const formatDaysLabel = (days) => (days === 1 ? 'día' : 'días')

function Countdown({ days, callNumber }) {
  const isToday = days === 0

  return (
    <Box
      sx={{
        display: 'grid',
        pr: 2,
        borderRight: 1,
        borderColor: 'grey.600',
        flexShrink: 0,
      }}
    >
      <Typography
        component="span"
        sx={{ fontSize: { xs: '2.5rem', md: '3.5rem' }, lineHeight: { xs: '3rem', md: '4rem' }, fontWeight: 300 }}
      >
        {isToday ? 'Hoy' : days}
      </Typography>
      <Typography variant="caption" component="span" sx={{ color: 'grey.100' }}>
        {isToday ? 'se celebra la' : `${formatDaysLabel(days)} para la`}
        <br />
        {formatCallOrdinal(callNumber)}
      </Typography>
    </Box>
  )
}

function NextMeetingCard({ calls, title, children, sx = [] }) {
  const nextCall = findNextCall(calls)

  return (
    <Paper
      component="section"
      aria-label="Próxima junta"
      elevation={0}
      sx={[
        {
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          borderRadius: 2,
          p: { xs: 2.5, md: 4 },
          display: 'grid',
          gap: 2,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Typography variant="overline" component="p" sx={{ color: 'grey.100' }}>
        Próxima junta
      </Typography>
      {title && (
        <Typography variant="h3" component="h2" sx={{ color: 'inherit' }}>
          {title}
        </Typography>
      )}
      {nextCall && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Countdown days={getDaysUntil(nextCall.starts_at)} callNumber={nextCall.call_number} />
          <Box sx={{ display: 'grid', gap: 0.5, typography: 'body2', color: 'grey.100' }}>
            <Typography variant="subtitle2" component="span" sx={{ color: 'primary.contrastText' }}>
              {formatCallDay(nextCall.starts_at)}
            </Typography>
            <span>{`${formatCallTime(nextCall.starts_at)} · ${formatCallOrdinal(nextCall.call_number)}`}</span>
            {nextCall.location && <span>{nextCall.location}</span>}
          </Box>
        </Box>
      )}
      {children}
    </Paper>
  )
}

export default NextMeetingCard
