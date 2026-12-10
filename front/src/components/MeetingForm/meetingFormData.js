const MADRID_TIME_ZONE = 'Europe/Madrid'
const UTC_OFFSET = '+00:00'
const GMT_PREFIX = 'GMT'
const FIRST_CALL_NUMBER = 1
const SECOND_CALL_NUMBER = 2

const madridDateTimeFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: MADRID_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export const ORDINARY = 'ordinary'
export const EXTRAORDINARY = 'extraordinary'

const CALL_NAMES = ['first_call', 'second_call']
const EMPTY_CALL = { date: '', time: '', location: '', online_url: '' }

export const EMPTY_MEETING_FORM = {
  first_call: EMPTY_CALL,
  second_call: EMPTY_CALL,
  type: ORDINARY,
  title: '',
  announcement: '',
  legal_terms: '',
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

const toMadridDateAndTime = (isoDate) => {
  const parts = Object.fromEntries(
    madridDateTimeFormat.formatToParts(new Date(isoDate)).map(({ type, value }) => [type, value]),
  )
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

const buildCallForm = (call) =>
  call
    ? { ...toMadridDateAndTime(call.starts_at), location: call.location ?? '', online_url: call.online_url ?? '' }
    : EMPTY_CALL

const findCall = (meeting, callNumber) => meeting.calls.find((call) => call.call_number === callNumber)

export const buildMeetingForm = (meeting) => ({
  first_call: buildCallForm(findCall(meeting, FIRST_CALL_NUMBER)),
  second_call: buildCallForm(findCall(meeting, SECOND_CALL_NUMBER)),
  type: meeting.type,
  title: meeting.title,
  announcement: meeting.announcement,
  legal_terms: meeting.legal_terms,
})

export const isSameMeetingForm = (form, savedForm) => JSON.stringify(form) === JSON.stringify(savedForm)

export const isSameCall = (call, savedCall) =>
  Object.keys(EMPTY_CALL).every((field) => call[field].trim() === savedCall[field].trim())

export const haveCallsChanged = (form, savedForm) =>
  CALL_NAMES.some((callName) => !isSameCall(form[callName], savedForm[callName]))

export const buildMeetingUpdateData = (form, savedForm) => {
  const { first_call: firstCall, second_call: secondCall, ...meetingData } = buildMeetingData(form)
  const calls = { first_call: firstCall, second_call: secondCall }
  const changedCalls = Object.entries(calls).filter(([callName]) => !isSameCall(form[callName], savedForm[callName]))
  return { ...meetingData, legal_terms: valueOrNull(form.legal_terms), ...Object.fromEntries(changedCalls) }
}
