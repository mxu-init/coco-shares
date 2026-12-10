const LOCALE = 'es-ES'
const MADRID_TIME_ZONE = 'Europe/Madrid'
const ONE_MINUTE_MS = 60 * 1000
const SENT_STATUS = 'sent'
const FAILED_STATUS = 'failed'

export const REPRESENTATION_FORM_STATES = {
  PENDING: 'pending',
  SELECTED: 'selected',
  SENT: 'sent',
  FAILED: 'failed',
  CLOSED: 'closed',
}

const longDateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full', timeZone: MADRID_TIME_ZONE })
const shortDateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: MADRID_TIME_ZONE,
})
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: MADRID_TIME_ZONE,
})

export const RECEIVED_STATUS_VIEWS = {
  [SENT_STATUS]: { label: 'Enviado', color: 'success' },
  [FAILED_STATUS]: { label: 'Error en el envío', color: 'error' },
}

export const formatSubmissionDeadline = (deadline) => {
  const lastMinute = new Date(new Date(deadline).getTime() - ONE_MINUTE_MS)
  return `${longDateFormat.format(lastMinute)} a las ${timeFormat.format(lastMinute)} h`
}

export const formatSentAt = (sentAt) => {
  const sentDate = new Date(sentAt)
  return `${shortDateFormat.format(sentDate)} a las ${timeFormat.format(sentDate)} h`
}

export const getRepresentationFormState = (representationForm, hasSelectedFile) => {
  if (representationForm.status === SENT_STATUS) return REPRESENTATION_FORM_STATES.SENT
  if (!representationForm.can_submit) return REPRESENTATION_FORM_STATES.CLOSED
  if (representationForm.status === FAILED_STATUS) return REPRESENTATION_FORM_STATES.FAILED
  if (hasSelectedFile) return REPRESENTATION_FORM_STATES.SELECTED
  return REPRESENTATION_FORM_STATES.PENDING
}

export const getRepresentationFormView = (representationForm) => {
  const deadline = formatSubmissionDeadline(representationForm.deadline)
  if (representationForm.status === SENT_STATUS) {
    return {
      message: `Se recibió el ${formatSentAt(representationForm.sent_at)} y se ha remitido por correo a la sociedad.`,
    }
  }
  if (!representationForm.can_submit) {
    return { message: `El plazo para enviar el boletín terminó el ${deadline}.` }
  }
  if (representationForm.status === FAILED_STATUS) {
    return {
      message: `No se pudo enviar su boletín el ${formatSentAt(representationForm.sent_at)}. Vuelva a subir el PDF para reenviarlo antes del ${deadline}.`,
      submitLabel: 'Reenviar boletín',
    }
  }
  return { message: `Puede enviarlo hasta el ${deadline}.`, submitLabel: 'Enviar boletín' }
}
