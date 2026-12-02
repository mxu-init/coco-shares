const MADRID_TIME_ZONE = 'Europe/Madrid'
const UTC_OFFSET = '+00:00'
const GMT_PREFIX = 'GMT'

export const ORDINARY = 'ordinary'
export const EXTRAORDINARY = 'extraordinary'

const EMPTY_CALL = { date: '', time: '', location: '', online_url: '' }

export const EMPTY_MEETING_FORM = {
  first_call: EMPTY_CALL,
  second_call: EMPTY_CALL,
  type: ORDINARY,
  title: '',
  announcement: '',
}

const valueOrNull = (value) => value.trim() || null

const getMadridOffset = (date, time) => {
  const offsetName = new Intl.DateTimeFormat('en-US', { timeZone: MADRID_TIME_ZONE, timeZoneName: 'longOffset' })
    .formatToParts(new Date(`${date}T${time}:00Z`))
    .find((part) => part.type === 'timeZoneName').value
  return offsetName.replace(GMT_PREFIX, '') || UTC_OFFSET
}

export const toMadridDateTime = (date, time) => `${date}T${time}:00${getMadridOffset(date, time)}`

export const isCallEmpty = (call) => Object.values(call).every((value) => !value.trim())

const buildCall = (call) => ({
  starts_at: toMadridDateTime(call.date, call.time),
  location: valueOrNull(call.location),
  online_url: valueOrNull(call.online_url),
})

export const buildMeetingData = (form) => ({
  type: form.type,
  title: form.title.trim(),
  announcement: valueOrNull(form.announcement),
  first_call: buildCall(form.first_call),
  second_call: isCallEmpty(form.second_call) ? null : buildCall(form.second_call),
})
