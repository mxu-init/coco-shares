import { Box, Paper, Typography } from '@mui/material'
import { COMPANY_LEGAL_NAME } from '../../company'
import { findNextCall, formatLongDate } from '../CurrentMeeting/meetingFormatters'
import { MEETING_TYPE_LABELS } from '../MeetingSummaryCard/meetingSummaryLabels'
import MeetingCallCard from '../MeetingCallCard/MeetingCallCard'
import NextMeetingCard from '../NextMeetingCard/NextMeetingCard'
import PageHeader from '../PageHeader/PageHeader'
import ShareholderAccessCard from '../ShareholderAccessCard/ShareholderAccessCard'

const READING_MAX_WIDTH = 720

const buildMeetingSummary = (meeting) => {
  const typeLabel = MEETING_TYPE_LABELS[meeting.type]
  if (!meeting.published_at) return typeLabel
  return `${typeLabel} · Publicada el ${formatLongDate(meeting.published_at)}`
}

function MeetingHero({ meeting }) {
  return (
    <Box
      component="section"
      aria-label="Junta convocada"
      sx={{
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        mx: { xs: -2, sm: 0 },
        mt: { xs: -3, sm: 0 },
        borderRadius: { xs: 0, sm: 2 },
        p: { xs: 3, sm: 4, md: 5 },
        display: 'grid',
        gap: { xs: 2.5, md: 4 },
        gridTemplateColumns: { md: 'minmax(0, 1.3fr) minmax(0, 1fr)' },
        alignItems: 'center',
      }}
    >
      <Box sx={{ display: 'grid', gap: 1 }}>
        <PageHeader overline="Anuncio de convocatoria" title={meeting.title} isInverse />
        <Typography variant="subtitle2" component="p">
          {buildMeetingSummary(meeting)}
        </Typography>
        <Typography sx={{ color: 'grey.100' }}>
          {`El Consejo de Administración de ${COMPANY_LEGAL_NAME} convoca a los señores accionistas a la junta, en el lugar y las fechas que se indican.`}
        </Typography>
      </Box>
      <NextMeetingCard calls={meeting.calls} sx={{ bgcolor: 'primaryHover', borderRadius: 1.5 }} />
    </Box>
  )
}

function MeetingAnnouncement({ meeting }) {
  const nextCall = findNextCall(meeting.calls)

  return (
    <>
      <MeetingHero meeting={meeting} />
      <Box
        sx={{
          display: 'grid',
          gap: { xs: 3, md: 4 },
          gridTemplateColumns: { md: 'minmax(0, 1.6fr) minmax(0, 1fr)' },
          alignItems: 'start',
        }}
      >
        <Box component="section" sx={{ display: 'grid', gap: 2 }}>
          <Typography variant="h3" component="h2">
            Convocatorias
          </Typography>
          <Box sx={{ display: 'grid', gap: 1.5 }}>
            {meeting.calls.map((call) => (
              <MeetingCallCard key={call.call_number} call={call} isNext={call === nextCall} />
            ))}
          </Box>
        </Box>
        <ShareholderAccessCard
          description="La documentación de la junta y el boletín de representación están disponibles en la zona privada del portal."
          note="Si no tiene acceso, contacte con la sociedad."
        />
      </Box>
      <Box component="section" sx={{ display: 'grid', gap: 2 }}>
        <Typography variant="h3" component="h2">
          Texto del anuncio
        </Typography>
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5 }}>
          <Typography sx={{ whiteSpace: 'pre-line', maxWidth: READING_MAX_WIDTH }}>{meeting.announcement}</Typography>
        </Paper>
      </Box>
    </>
  )
}

export default MeetingAnnouncement
