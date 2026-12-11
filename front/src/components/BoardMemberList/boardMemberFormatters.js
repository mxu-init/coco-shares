const NO_DATE_LABEL = '—'

export const formatBoardDate = (isoDate) => {
  if (!isoDate) return NO_DATE_LABEL
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

export const formatDirectorType = (directorType) => directorType ?? NO_DATE_LABEL
