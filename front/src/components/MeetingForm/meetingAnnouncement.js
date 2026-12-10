import { EXTRAORDINARY, ORDINARY, isCallEmpty } from './meetingFormData'

const TYPE_MARK = '{tipo}'
const CALLS_MARK = '{convocatorias}'
const DATE_LOCALE = 'es-ES'
const FIRST_CALL_ORDINAL = 'primera'
const SECOND_CALL_ORDINAL = 'segunda'
const ONLINE_PLACE = 'de forma telemática (el enlace está disponible en la zona privada del accionista)'
const TITLE_PREFIX = 'Junta General'
const MEETING_TYPE_NAMES = { [ORDINARY]: 'Ordinaria', [EXTRAORDINARY]: 'Extraordinaria' }

const dateFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const formatDate = (date) => dateFormatter.format(new Date(`${date}T00:00:00Z`))

const describePlace = (call) => {
  const location = call.location.trim()
  const hasOnlineUrl = Boolean(call.online_url.trim())
  if (location && hasOnlineUrl) return `en ${location} y ${ONLINE_PLACE}`
  if (hasOnlineUrl) return ONLINE_PLACE
  return `en ${location}`
}

const describeCall = (ordinal, call) =>
  `en ${ordinal} convocatoria, el día ${formatDate(call.date)}, a las ${call.time} h, ${describePlace(call)}`

export const describeCalls = (form) => {
  const firstCall = describeCall(FIRST_CALL_ORDINAL, form.first_call)
  if (isCallEmpty(form.second_call)) return firstCall
  return `${firstCall}, y ${describeCall(SECOND_CALL_ORDINAL, form.second_call)}`
}

export const buildMeetingTitle = (form) =>
  `${TITLE_PREFIX} ${MEETING_TYPE_NAMES[form.type]} ${new Date(form.first_call.date).getUTCFullYear()}`

export const fillAnnouncement = (template, form) =>
  template.replaceAll(TYPE_MARK, MEETING_TYPE_NAMES[form.type]).replaceAll(CALLS_MARK, describeCalls(form))

export const regenerateTexts = (template, form) => ({
  ...form,
  title: buildMeetingTitle(form),
  announcement: fillAnnouncement(template, form),
})

export const updateCallsInTexts = (form, previousForm) => {
  const previousCalls = describeCalls(previousForm)
  if (!form.announcement.includes(previousCalls)) return null
  const previousTitle = buildMeetingTitle(previousForm)
  return {
    ...form,
    title: form.title === previousTitle ? buildMeetingTitle(form) : form.title,
    announcement: form.announcement.replace(previousCalls, describeCalls(form)),
  }
}
