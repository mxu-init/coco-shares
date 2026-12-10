import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import { Box, Paper, Typography } from '@mui/material'
import PageHeader from '../PageHeader/PageHeader'
import ShareholderAccessCard from '../ShareholderAccessCard/ShareholderAccessCard'

const EMPTY_ICON_SIZE = 56
const EMPTY_TEXT_MAX_WIDTH = 480

function NoMeetingAnnouncement({ text }) {
  return (
    <>
      <PageHeader overline="Anuncio de convocatoria" title="Anuncio de convocatoria de junta" />
      <Paper
        variant="outlined"
        sx={{
          px: 3,
          py: 4,
          borderRadius: 1.5,
          display: 'grid',
          justifyItems: 'center',
          gap: 1.5,
          textAlign: 'center',
        }}
      >
        <Box
          sx={{
            width: EMPTY_ICON_SIZE,
            height: EMPTY_ICON_SIZE,
            borderRadius: '50%',
            bgcolor: 'primary.light',
            color: 'primary.main',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <EventBusyOutlined aria-hidden="true" />
        </Box>
        <Typography variant="h4" component="h2">
          No hay ninguna junta convocada
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: EMPTY_TEXT_MAX_WIDTH }}>
          A la fecha de hoy, el Consejo de Administración no ha convocado ninguna Junta General de Accionistas.
        </Typography>
      </Paper>
      <Box
        sx={{
          display: 'grid',
          gap: { xs: 3, md: 4 },
          gridTemplateColumns: { md: 'minmax(0, 1.6fr) minmax(0, 1fr)' },
          alignItems: 'start',
        }}
      >
        {text.body && (
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5 }}>
            <Typography sx={{ whiteSpace: 'pre-line' }}>{text.body}</Typography>
          </Paper>
        )}
        <ShareholderAccessCard description="Consulte el histórico de juntas y el accionariado de la sociedad." />
      </Box>
    </>
  )
}

export default NoMeetingAnnouncement
