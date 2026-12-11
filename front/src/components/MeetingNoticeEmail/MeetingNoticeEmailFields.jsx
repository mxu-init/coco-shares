import { Alert, AlertTitle, Box, Button, Checkbox, FormControlLabel, TextField, Typography } from '@mui/material'
import MailOutlined from '@mui/icons-material/MailOutlined'
import RestartAltOutlined from '@mui/icons-material/RestartAltOutlined'
import { useNoticeRecipientsCount } from '../../hooks/useNoticeRecipientsCount'
import { resetNoticeEmailTexts } from './meetingNoticeEmail'

const BODY_MIN_ROWS = 12
const REQUIRED_SUBJECT_MESSAGE = 'Escriba el asunto del correo'
const REQUIRED_BODY_MESSAGE = 'Escriba el texto del correo'

const buildRecipientsTitle = (recipientCount) =>
  recipientCount === null ? 'Destinatarios: todos los accionistas' : `Destinatarios: todos los accionistas (${recipientCount})`

function MeetingNoticeEmailFields({ meeting, noticeEmail, onChange }) {
  const recipientCount = useNoticeRecipientsCount()

  const changeField = (event) => onChange({ ...noticeEmail, [event.target.name]: event.target.value })

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={noticeEmail.shouldSend}
              onChange={(event) => onChange({ ...noticeEmail, shouldSend: event.target.checked })}
            />
          }
          label="Enviar el correo de convocatoria a los accionistas al publicar"
        />
        <Typography variant="caption" color="text.secondary" component="p" sx={{ pl: 4 }}>
          Si ya lo envió en una publicación anterior, los accionistas lo recibirán de nuevo.
        </Typography>
      </Box>
      {noticeEmail.shouldSend && (
        <>
          <Alert severity="info" icon={<MailOutlined />}>
            <AlertTitle>{buildRecipientsTitle(recipientCount)}</AlertTitle>
            El correo se enviará al publicar la junta. Se rellena con el anuncio de la junta; puede cambiarlo antes de
            enviarlo.
          </Alert>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              size="small"
              startIcon={<RestartAltOutlined />}
              onClick={() => onChange(resetNoticeEmailTexts(noticeEmail, meeting))}
            >
              Restablecer texto base
            </Button>
          </Box>
          <TextField
            fullWidth
            label="Asunto"
            name="subject"
            value={noticeEmail.subject}
            onChange={changeField}
            error={!noticeEmail.subject.trim()}
            helperText={noticeEmail.subject.trim() ? ' ' : REQUIRED_SUBJECT_MESSAGE}
          />
          <TextField
            fullWidth
            multiline
            minRows={BODY_MIN_ROWS}
            label="Texto del correo"
            name="body"
            value={noticeEmail.body}
            onChange={changeField}
            error={!noticeEmail.body.trim()}
            helperText={noticeEmail.body.trim() ? ' ' : REQUIRED_BODY_MESSAGE}
          />
        </>
      )}
    </Box>
  )
}

export default MeetingNoticeEmailFields
