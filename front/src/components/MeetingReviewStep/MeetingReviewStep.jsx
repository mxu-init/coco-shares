import { useState } from 'react'
import { Alert, Box, Button, Paper, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import PublishOutlined from '@mui/icons-material/PublishOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import { MEETING_PHASES, MEETING_STATUS, getMeetingStatus } from '../../pages/meetings/meetingConfig'
import { updateMeetingStatus } from '../../services/meetingService'
import { SHAREHOLDER_ROLE } from '../../userRoles'
import MeetingAnnouncement from '../MeetingAnnouncement/MeetingAnnouncement'
import MeetingOverview from '../MeetingOverview/MeetingOverview'
import { buildNoticeData } from '../MeetingNoticeEmail/meetingNoticeEmail'
import MeetingStepper from '../MeetingStepper/MeetingStepper'
import { MEETING_WIZARD_STEPS, REVIEW_STEP } from '../MeetingStepper/meetingSteps'
import { PREVIEW_AUDIENCES, PRIVATE_AUDIENCE, PUBLIC_AUDIENCE } from './meetingPreviewAudiences'
import { FORM_ACTIONS_SX } from '../../formActions'

const PREVIEW_TITLE_ID = 'meeting-preview-title'
const PREVIEW_VIEWER = { role: SHAREHOLDER_ROLE }
const AUDIENCE_TOGGLE_SX = { width: { xs: '100%', sm: 'auto' }, '& .MuiToggleButton-root': { flex: { xs: 1, sm: 'none' } } }
const ARCHIVE_TEXT = 'Pasará al histórico automáticamente cuando termine el día de su última convocatoria.'
const PUBLISH_WITH_EMAIL_TEXT = `Al publicarla, la junta aparecerá en el anuncio público y en la zona privada, y se enviará el correo de convocatoria a todos los accionistas. ${ARCHIVE_TEXT}`
const PUBLISH_WITHOUT_EMAIL_TEXT = `Al publicarla, la junta aparecerá en el anuncio público y en la zona privada. No se enviará el correo de convocatoria. ${ARCHIVE_TEXT}`

function MeetingPreview({ meeting, audience }) {
  if (audience === PUBLIC_AUDIENCE) return <MeetingAnnouncement meeting={meeting} />

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <Typography variant="h2" component="p">
        {meeting.title}
      </Typography>
      <MeetingOverview meeting={meeting} phase={MEETING_PHASES.CURRENT} currentUser={PREVIEW_VIEWER} />
    </Box>
  )
}

function MeetingReviewStep({ meeting, noticeEmail, onBack, onFinish, onPublished }) {
  const [audience, setAudience] = useState(PUBLIC_AUDIENCE)
  const [isPublishing, setIsPublishing] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)
  const isDraft = getMeetingStatus(meeting) === MEETING_STATUS.DRAFT
  const { viewer, note } = PREVIEW_AUDIENCES[audience]

  const publish = async () => {
    setErrorMessage(null)
    setIsPublishing(true)
    try {
      onPublished(await updateMeetingStatus(meeting.id, MEETING_STATUS.PUBLISHED, buildNoticeData(noticeEmail)))
    } catch (error) {
      setErrorMessage(error.message)
      setIsPublishing(false)
    }
  }

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <MeetingStepper activeStep={REVIEW_STEP} steps={MEETING_WIZARD_STEPS} />
      <Typography variant="h3" component="h3">
        Revisar y publicar
      </Typography>
      <Box component="section" aria-labelledby={PREVIEW_TITLE_ID} sx={{ display: 'grid', gap: 1.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Typography id={PREVIEW_TITLE_ID} variant="subtitle1" component="h4">
            Vista previa
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            aria-label="Ver como"
            value={audience}
            sx={AUDIENCE_TOGGLE_SX}
            onChange={(_, value) => value && setAudience(value)}
          >
            {[PUBLIC_AUDIENCE, PRIVATE_AUDIENCE].map((key) => (
              <ToggleButton key={key} value={key}>
                {PREVIEW_AUDIENCES[key].label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>
        <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
          <Typography
            variant="caption"
            component="p"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1, bgcolor: 'grey.100', color: 'text.secondary' }}
          >
            <VisibilityOutlined fontSize="small" aria-hidden="true" />
            {`Así lo verá: ${viewer}`}
          </Typography>
          <Box inert sx={{ display: 'grid', gap: 3, p: { xs: 2, md: 3 }, bgcolor: 'background.default' }}>
            <MeetingPreview meeting={meeting} audience={audience} />
          </Box>
        </Paper>
        <Typography variant="caption" color="text.secondary">
          {note}
        </Typography>
      </Box>
      {isDraft && (
        <Alert severity="info">
          <Typography variant="subtitle2" component="p">
            Antes de publicar
          </Typography>
          {noticeEmail?.shouldSend ? PUBLISH_WITH_EMAIL_TEXT : PUBLISH_WITHOUT_EMAIL_TEXT}
        </Alert>
      )}
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <Box sx={FORM_ACTIONS_SX}>
        <Button onClick={onBack}>
          Anterior
        </Button>
        <Button variant={isDraft ? 'outlined' : 'contained'} onClick={() => onFinish(meeting)} disabled={isPublishing}>
          {isDraft ? 'Guardar borrador' : 'Finalizar'}
        </Button>
        {isDraft && (
          <Button variant="contained" startIcon={<PublishOutlined />} onClick={publish} disabled={isPublishing}>
            Publicar junta
          </Button>
        )}
      </Box>
    </Box>
  )
}

export default MeetingReviewStep
