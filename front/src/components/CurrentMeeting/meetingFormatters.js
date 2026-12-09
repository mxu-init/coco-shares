const LOCALE = 'es-ES'
const MADRID_TIME_ZONE = 'Europe/Madrid'

const dayFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full', timeZone: MADRID_TIME_ZONE })
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: MADRID_TIME_ZONE,
})
const yearFormat = new Intl.DateTimeFormat(LOCALE, { year: 'numeric', timeZone: MADRID_TIME_ZONE })
const shortDateFormat = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: MADRID_TIME_ZONE,
})

export const formatCallDateTime = (isoDate) => {
  const date = new Date(isoDate)
  return `${dayFormat.format(date)}, ${timeFormat.format(date)} h`
}

export const formatShortDate = (isoDate) => shortDateFormat.format(new Date(isoDate))

export const getMadridYear = (isoDate) => yearFormat.format(new Date(isoDate))

const MS_PER_DAY = 24 * 60 * 60 * 1000
const DAY_KEY_LOCALE = 'en-CA'

const dayKeyFormat = new Intl.DateTimeFormat(DAY_KEY_LOCALE, {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: MADRID_TIME_ZONE,
})
const longDateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: MADRID_TIME_ZONE })
const monthFormat = new Intl.DateTimeFormat(LOCALE, { month: 'short', timeZone: MADRID_TIME_ZONE })
const dayOfMonthFormat = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', timeZone: MADRID_TIME_ZONE })
const weekdayFormat = new Intl.DateTimeFormat(LOCALE, { weekday: 'short', timeZone: MADRID_TIME_ZONE })

const capitalize = (text) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

const toMadridDay = (date) => Date.parse(dayKeyFormat.format(date))

export const getDaysUntil = (isoDate, now = new Date()) =>
  Math.round((toMadridDay(new Date(isoDate)) - toMadridDay(now)) / MS_PER_DAY)

export const findNextCall = (calls, now = new Date()) =>
  calls.find((call) => getDaysUntil(call.starts_at, now) >= 0) ?? calls.at(-1)

export const formatCallDay = (isoDate) => capitalize(dayFormat.format(new Date(isoDate)))

export const formatToday = () => formatCallDay(new Date())

export const formatCallTime = (isoDate) => `${timeFormat.format(new Date(isoDate))} h`

export const formatLongDate = (isoDate) => longDateFormat.format(new Date(isoDate))

export const getCallDateParts = (isoDate) => {
  const date = new Date(isoDate)
  return {
    month: monthFormat.format(date).replace('.', ''),
    day: dayOfMonthFormat.format(date),
    weekday: weekdayFormat.format(date).replace('.', ''),
  }
}

export const formatCallOrdinal = (callNumber) => `${callNumber}.ª convocatoria`
