const LOCALE = 'es-ES'
const MADRID_TIME_ZONE = 'Europe/Madrid'
const NO_CALLS_LABEL = 'Sin convocatorias'

export const MEETING_TYPE_LABELS = {
  ordinary: 'Junta ordinaria',
  extraordinary: 'Junta extraordinaria',
}

export const PHASE_LABELS = {
  draft: 'Borrador',
  current: 'Vigente',
  historic: 'Histórica',
}

const lastCallFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'long', timeZone: MADRID_TIME_ZONE })

export const formatLastCallDate = (isoDate) =>
  isoDate ? lastCallFormat.format(new Date(isoDate)) : NO_CALLS_LABEL
