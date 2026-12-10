import { Alert, Box, Button, Typography } from '@mui/material'
import { MEETING_STATUS, getMeetingStatus } from '../../pages/meetings/meetingConfig'
import MeetingNoticeEmailFields from '../MeetingNoticeEmail/MeetingNoticeEmailFields'
import { isNoticeEmailComplete } from '../MeetingNoticeEmail/meetingNoticeEmail'
import MeetingStepper from '../MeetingStepper/MeetingStepper'
import { MEETING_WIZARD_STEPS, NOTICE_EMAIL_STEP } from '../MeetingStepper/meetingSteps'

const ALREADY_PUBLISHED_MESSAGE =
  'Esta junta ya está publicada. El correo de convocatoria solo se envía al publicarla.'

function MeetingNoticeEmailStep({ meeting, noticeEmail, onNoticeEmailChange, onBack, onNext }) {
  const isDraft = getMeetingStatus(meeting) === MEETING_STATUS.DRAFT

  return (
    <Box sx={{ display: 'grid', gap: 3 }}>
      <MeetingStepper activeStep={NOTICE_EMAIL_STEP} steps={MEETING_WIZARD_STEPS} />
      <Typography variant="h3" component="h3">
        Correo de convocatoria
      </Typography>
      {isDraft ? (
        <MeetingNoticeEmailFields meeting={meeting} noticeEmail={noticeEmail} onChange={onNoticeEmailChange} />
      ) : (
        <Alert severity="info">{ALREADY_PUBLISHED_MESSAGE}</Alert>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Button variant="outlined" onClick={onBack}>
          Anterior
        </Button>
        <Button variant="contained" onClick={onNext} disabled={isDraft && !isNoticeEmailComplete(noticeEmail)}>
          Siguiente
        </Button>
      </Box>
    </Box>
  )
}

export default MeetingNoticeEmailStep
