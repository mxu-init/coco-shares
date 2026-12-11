import { useEffect, useState } from 'react'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import FolderOpenOutlined from '@mui/icons-material/FolderOpenOutlined'
import SendOutlined from '@mui/icons-material/SendOutlined'
import { Alert, Box, Button, CircularProgress, Container, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import HeroPanel from '../../components/HeroPanel/HeroPanel'
import NextMeetingCard from '../../components/NextMeetingCard/NextMeetingCard'
import PageHeader from '../../components/PageHeader/PageHeader'
import QuickLinks from '../../components/QuickLinks/QuickLinks'
import ShareholderInfo from '../../components/ShareholderInfo/ShareholderInfo'
import { formatToday } from '../../components/CurrentMeeting/meetingFormatters'
import { canSendRepresentationForm } from '../../components/RepresentationFormUpload/representationFormRules'
import { fetchCurrentMeeting } from '../../services/meetingService'
import { fetchMyRepresentationForm } from '../../services/representationFormService'
import { MEETINGS_PATH } from '../meetings/meetingConfig'
import { MANAGEMENT_ROLES } from '../../userRoles'
import { buildHomeLinks, canStillSendForm } from './homeLinks'

const loadMeetingSummary = async (canSendForm) => {
  const { meeting } = await fetchCurrentMeeting()
  if (!meeting || !canSendForm) return { meeting, representationForm: null }
  return { meeting, representationForm: await fetchMyRepresentationForm(meeting.id) }
}

function MeetingAction({ representationForm }) {
  const shouldSendForm = canStillSendForm(representationForm)

  return (
    <Button
      component={RouterLink}
      to={MEETINGS_PATH}
      variant="contained"
      color="secondary"
      startIcon={shouldSendForm ? <SendOutlined /> : <FolderOpenOutlined />}
      sx={{ justifySelf: { sm: 'start' }, minHeight: 48 }}
    >
      {shouldSendForm ? 'Enviar boletín' : 'Ver documentación'}
    </Button>
  )
}

function NoMeetingNotice() {
  return (
    <Box
      sx={{
        bgcolor: 'primaryHover',
        borderRadius: 1.5,
        p: { xs: 2.5, md: 4 },
        display: 'grid',
        justifyItems: 'center',
        gap: 1.5,
        textAlign: 'center',
      }}
    >
      <EventBusyOutlined aria-hidden="true" />
      <Typography variant="h4" component="h2" sx={{ color: 'inherit' }}>
        No hay ninguna junta convocada
      </Typography>
      <Typography variant="body2" sx={{ color: 'grey.100' }}>
        Le avisaremos por correo electrónico cuando el Consejo de Administración convoque una nueva junta.
      </Typography>
    </Box>
  )
}

function MeetingSummary({ summary }) {
  if (summary === null) {
    return <CircularProgress aria-label="Cargando la próxima junta" sx={{ color: 'inherit', justifySelf: 'center' }} />
  }
  if (summary.errorMessage) return <Alert severity="error">{summary.errorMessage}</Alert>
  if (!summary.meeting) return <NoMeetingNotice />

  return (
    <NextMeetingCard calls={summary.meeting.calls} title={summary.meeting.title} isNested>
      <MeetingAction representationForm={summary.representationForm} />
    </NextMeetingCard>
  )
}

function PrivateHome({ currentUser }) {
  const canSendForm = canSendRepresentationForm(currentUser)
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    loadMeetingSummary(canSendForm)
      .then((meetingSummary) => {
        if (isCurrentRequest) setSummary({ ...meetingSummary, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setSummary({ meeting: null, representationForm: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [canSendForm])

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, display: 'grid', gap: { xs: 3, md: 4 } }}>
      <HeroPanel label="Resumen">
        <Box sx={{ display: 'grid', gap: 1 }}>
          <PageHeader overline={formatToday()} title={`Hola, ${currentUser.first_name}`} isInverse />
          <Typography sx={{ color: 'grey.100' }}>
            Consulte la próxima junta, su documentación y la información de la sociedad.
          </Typography>
        </Box>
        <MeetingSummary summary={summary} />
      </HeroPanel>
      <ShareholderInfo canEditText={MANAGEMENT_ROLES.includes(currentUser.role)} />
      <QuickLinks links={buildHomeLinks(summary?.representationForm)} />
    </Container>
  )
}

export default PrivateHome
