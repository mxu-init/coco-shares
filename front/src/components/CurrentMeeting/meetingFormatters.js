const LOCALE = 'es-ES'
const MADRID_TIME_ZONE = 'Europe/Madrid'

const dayFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full', timeZone: MADRID_TIME_ZONE })
const timeFormat = new Intl.DateTimeFormat(LOCALE, {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: MADRID_TIME_ZONE,
})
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

export const formatUploadDate = (isoDate) => shortDateFormat.format(new Date(isoDate))