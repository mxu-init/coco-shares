const FULL_NAME_MAX_LENGTH = 200
const POSITION_MAX_LENGTH = 100
const DIRECTOR_TYPE_MAX_LENGTH = 100

export const REQUIRED_FULL_NAME_MESSAGE = 'Introduzca el nombre completo'
export const REQUIRED_POSITION_MESSAGE = 'Introduzca el cargo'
export const REQUIRED_FIRST_APPOINTED_AT_MESSAGE = 'Introduzca la fecha del primer nombramiento'
export const REELECTION_BEFORE_APPOINTMENT_MESSAGE =
  'La última reelección no puede ser anterior al primer nombramiento'

const maxLengthMessage = (label, maxLength) => `${label} no puede superar los ${maxLength} caracteres`

const validateRequiredText = (value, maxLength, requiredMessage, label) => {
  const text = value.trim()
  if (!text) return requiredMessage
  return text.length <= maxLength ? '' : maxLengthMessage(label, maxLength)
}

const validateDirectorType = (directorType) =>
  directorType.trim().length <= DIRECTOR_TYPE_MAX_LENGTH
    ? ''
    : maxLengthMessage('El tipo de consejero', DIRECTOR_TYPE_MAX_LENGTH)

const validateLastReelectedAt = ({ first_appointed_at: firstAppointedAt, last_reelected_at: lastReelectedAt }) => {
  if (!lastReelectedAt || !firstAppointedAt) return ''
  return lastReelectedAt < firstAppointedAt ? REELECTION_BEFORE_APPOINTMENT_MESSAGE : ''
}

export const validateBoardMemberForm = (values) => {
  const fieldErrors = {
    full_name: validateRequiredText(values.full_name, FULL_NAME_MAX_LENGTH, REQUIRED_FULL_NAME_MESSAGE, 'El nombre'),
    position: validateRequiredText(values.position, POSITION_MAX_LENGTH, REQUIRED_POSITION_MESSAGE, 'El cargo'),
    director_type: validateDirectorType(values.director_type),
    first_appointed_at: values.first_appointed_at ? '' : REQUIRED_FIRST_APPOINTED_AT_MESSAGE,
    last_reelected_at: validateLastReelectedAt(values),
  }
  return Object.fromEntries(Object.entries(fieldErrors).filter(([, message]) => message))
}

const emptyToNull = (value) => value.trim() || null

export const buildBoardMemberPayload = (values) => ({
  full_name: values.full_name.trim(),
  position: values.position.trim(),
  director_type: emptyToNull(values.director_type),
  first_appointed_at: values.first_appointed_at,
  last_reelected_at: values.last_reelected_at || null,
})

export const EMPTY_BOARD_MEMBER_FORM = {
  full_name: '',
  position: '',
  director_type: '',
  first_appointed_at: '',
  last_reelected_at: '',
}

export const toBoardMemberFormValues = (boardMember) => ({
  full_name: boardMember.full_name,
  position: boardMember.position,
  director_type: boardMember.director_type ?? '',
  first_appointed_at: boardMember.first_appointed_at,
  last_reelected_at: boardMember.last_reelected_at ?? '',
})
