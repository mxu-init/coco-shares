import api from './api'

const BOARD_MEMBERS_PATH = '/board-members'
const FETCH_BOARD_MEMBERS_ERROR =
  'No se ha podido cargar el consejo de administración. Inténtelo de nuevo más tarde.'
const SAVE_BOARD_MEMBER_ERROR = 'No se ha podido guardar el consejero. Inténtelo de nuevo más tarde.'
const DELETE_BOARD_MEMBER_ERROR = 'No se ha podido eliminar el consejero. Inténtelo de nuevo más tarde.'
const NOT_FOUND_STATUS = 404
const INVALID_DATA_STATUS = 422
const STATUSES_WITH_API_MESSAGE = [NOT_FOUND_STATUS, INVALID_DATA_STATUS]
const BOARD_MEMBER_FIELD_LABELS = {
  full_name: 'Nombre completo',
  position: 'Cargo',
  director_type: 'Tipo de consejero',
  first_appointed_at: 'Primer nombramiento',
  last_reelected_at: 'Última reelección',
}

const boardMemberPath = (boardMemberId) => `${BOARD_MEMBERS_PATH}/${boardMemberId}`

const buildInvalidFieldsMessage = (fieldErrors = []) => {
  const labels = fieldErrors.map((fieldError) => BOARD_MEMBER_FIELD_LABELS[fieldError.loc?.at(-1)])
  const knownLabels = [...new Set(labels.filter(Boolean))]
  if (knownLabels.length === 0) return null
  return `Revise estos campos: ${knownLabels.join(', ')}.`
}

const buildBoardMemberErrorMessage = (error, defaultMessage) => {
  const status = error.response?.status
  const responseData = error.response?.data
  if (!STATUSES_WITH_API_MESSAGE.includes(status)) return defaultMessage
  if (status === INVALID_DATA_STATUS) {
    const invalidFieldsMessage = buildInvalidFieldsMessage(responseData?.errors)
    if (invalidFieldsMessage) return invalidFieldsMessage
  }
  if (typeof responseData?.detail === 'string') return responseData.detail
  return defaultMessage
}

export const fetchBoardMembers = async () => {
  try {
    const response = await api.get(BOARD_MEMBERS_PATH)
    return response.data
  } catch (error) {
    throw new Error(FETCH_BOARD_MEMBERS_ERROR, { cause: error })
  }
}

export const createBoardMember = async (boardMemberData) => {
  try {
    const response = await api.post(BOARD_MEMBERS_PATH, boardMemberData)
    return response.data
  } catch (error) {
    throw new Error(buildBoardMemberErrorMessage(error, SAVE_BOARD_MEMBER_ERROR), { cause: error })
  }
}

export const updateBoardMember = async (boardMemberId, changes) => {
  try {
    const response = await api.patch(boardMemberPath(boardMemberId), changes)
    return response.data
  } catch (error) {
    throw new Error(buildBoardMemberErrorMessage(error, SAVE_BOARD_MEMBER_ERROR), { cause: error })
  }
}

export const deleteBoardMember = async (boardMemberId) => {
  try {
    await api.delete(boardMemberPath(boardMemberId))
  } catch (error) {
    throw new Error(buildBoardMemberErrorMessage(error, DELETE_BOARD_MEMBER_ERROR), { cause: error })
  }
}
