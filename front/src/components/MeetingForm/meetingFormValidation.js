import { isCallEmpty, toMadridDateTime } from './meetingFormData'

const TITLE_MAX_LENGTH = 255
const LOCATION_MAX_LENGTH = 255
const ONLINE_URL_MAX_LENGTH = 500
const HTTPS_URL_PATTERN = /^https:\/\/\S+$/
const FIRST_CALL = 'first_call'
const SECOND_CALL = 'second_call'

export const REQUIRED_DATE_MESSAGE = 'Introduzca la fecha'
export const REQUIRED_TIME_MESSAGE = 'Introduzca la hora'
export const REQUIRED_PLACE_MESSAGE = 'Introduzca un lugar o un enlace telemático'
export const LOCATION_TOO_LONG_MESSAGE = `El lugar no puede superar los ${LOCATION_MAX_LENGTH} caracteres`
export const INVALID_ONLINE_URL_MESSAGE = `El enlace debe empezar por https:// y tener como máximo ${ONLINE_URL_MAX_LENGTH} caracteres`
export const PAST_CALL_MESSAGE = 'La convocatoria debe ser posterior a la fecha actual'
export const SECOND_CALL_BEFORE_FIRST_MESSAGE = 'La 2.ª convocatoria debe ser posterior a la 1.ª'
export const REQUIRED_TITLE_MESSAGE = 'Introduzca el título de la junta'
export const TITLE_TOO_LONG_MESSAGE = `El título no puede superar los ${TITLE_MAX_LENGTH} caracteres`

const removeEmptyErrors = (errors) => Object.fromEntries(Object.entries(errors).filter(([, message]) => message))

const validateLocation = (call) => {
  if (!call.location.trim() && !call.online_url.trim()) return REQUIRED_PLACE_MESSAGE
  return call.location.trim().length <= LOCATION_MAX_LENGTH ? '' : LOCATION_TOO_LONG_MESSAGE
}

const validateOnlineUrl = (onlineUrl) => {
  const url = onlineUrl.trim()
  if (!url) return ''
  return HTTPS_URL_PATTERN.test(url) && url.length <= ONLINE_URL_MAX_LENGTH ? '' : INVALID_ONLINE_URL_MESSAGE
}

const getStartTime = (call) => new Date(toMadridDateTime(call.date, call.time))

const validateFutureStart = (call) => {
  if (!call.time) return ''
  return getStartTime(call) > new Date() ? '' : PAST_CALL_MESSAGE
}

const validateCall = (call, callName) => ({
  [`${callName}.date`]: call.date ? validateFutureStart(call) : REQUIRED_DATE_MESSAGE,
  [`${callName}.time`]: call.time ? '' : REQUIRED_TIME_MESSAGE,
  [`${callName}.location`]: validateLocation(call),
  [`${callName}.online_url`]: validateOnlineUrl(call.online_url),
})

const validateCallOrder = ({ first_call: firstCall, second_call: secondCall }) => {
  if (!firstCall.date || !firstCall.time || !secondCall.time) return ''
  return getStartTime(secondCall) > getStartTime(firstCall) ? '' : SECOND_CALL_BEFORE_FIRST_MESSAGE
}

const validateSecondCall = (form) => {
  if (isCallEmpty(form.second_call)) return {}
  const errors = validateCall(form.second_call, SECOND_CALL)
  const dateField = `${SECOND_CALL}.date`
  return { ...errors, [dateField]: errors[dateField] || validateCallOrder(form) }
}

export const validateCallsStep = (form) =>
  removeEmptyErrors({ ...validateCall(form.first_call, FIRST_CALL), ...validateSecondCall(form) })

export const validateDataStep = (form) => {
  const title = form.title.trim()
  if (!title) return { title: REQUIRED_TITLE_MESSAGE }
  return title.length <= TITLE_MAX_LENGTH ? {} : { title: TITLE_TOO_LONG_MESSAGE }
}
