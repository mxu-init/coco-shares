import { MEETING_STATUS_CHANGED_MESSAGES } from './meetingConfig'

const SUCCESS = 'success'
const WARNING = 'warning'

const countShareholders = (count) => `${count} ${count === 1 ? 'accionista' : 'accionistas'}`

export const buildStatusChangeFeedback = (meeting) => {
  const message = MEETING_STATUS_CHANGED_MESSAGES[meeting.status]
  const delivery = meeting.notice_delivery
  if (!delivery) return { severity: SUCCESS, message }
  const { recipient_count: recipientCount, failed_recipients: failedRecipients } = delivery
  if (recipientCount === 0) {
    return { severity: SUCCESS, message: `${message}. No había accionistas a los que enviar el correo de convocatoria.` }
  }
  if (failedRecipients.length === 0) {
    return {
      severity: SUCCESS,
      message: `${message}. Se ha enviado el correo de convocatoria a ${countShareholders(recipientCount)}.`,
    }
  }
  return {
    severity: WARNING,
    message: `${message}, pero el correo de convocatoria no se ha podido enviar a ${failedRecipients.length} de ${countShareholders(recipientCount)}: ${failedRecipients.join(', ')}.`,
  }
}
