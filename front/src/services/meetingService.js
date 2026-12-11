import api from './api'

const MEETINGS_PATH = '/meetings'
const CURRENT_MEETING_PATH = `${MEETINGS_PATH}/current`
const PUBLIC_MEETING_PATH = '/public/meeting'
const NO_ACTIVE_MEETING_TEXT_PATH = '/public/no-active-meeting'
const DEFAULT_TEXTS_PATH = `${MEETINGS_PATH}/default-texts`
const NOTICE_RECIPIENTS_PATH = `${MEETINGS_PATH}/notice-recipients`
const NOT_FOUND = 404
const CONFLICT = 409
const UNPROCESSABLE_CONTENT = 422

const INVALID_DATA_ERROR = 'Los datos enviados no son válidos'
const CREATE_MEETING_ERROR = 'No se ha podido guardar la junta. Inténtelo de nuevo más tarde.'
const FETCH_CURRENT_MEETING_ERROR = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
const FETCH_NO_ACTIVE_MEETING_TEXT_ERROR = 'No se ha podido cargar el anuncio. Inténtelo de nuevo más tarde.'
const FETCH_MEETINGS_ERROR = 'No se ha podido cargar el listado de juntas. Inténtelo de nuevo más tarde.'
const FETCH_MEETING_ERROR = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
const UPDATE_MEETING_STATUS_ERROR = 'No se ha podido cambiar el estado de la junta. Inténtelo de nuevo más tarde.'
const UPDATE_MEETING_ERROR = 'No se ha podido guardar la junta. Inténtelo de nuevo más tarde.'
const DELETE_MEETING_ERROR = 'No se ha podido borrar la junta. Inténtelo de nuevo más tarde.'
const ERRORS_WITH_DETAIL = [NOT_FOUND, CONFLICT, UNPROCESSABLE_CONTENT]
const MEETING_NOT_FOUND_STATUSES = [NOT_FOUND, UNPROCESSABLE_CONTENT]

const getMeetingDetailPath = (meetingId) => `${MEETINGS_PATH}/${meetingId}`

const getErrorMessage = (error) =>
  error.response?.status === UNPROCESSABLE_CONTENT ? INVALID_DATA_ERROR : CREATE_MEETING_ERROR

const getServerMessage = (error, fallbackMessage) =>
  ERRORS_WITH_DETAIL.includes(error.response?.status) ? error.response.data?.detail ?? fallbackMessage : fallbackMessage

const fetchAnnouncedMeeting = async (path) => {
  try {
    const response = await api.get(path)
    return { meeting: response.data, noMeetingMessage: null }
  } catch (error) {
    if (error.response?.status === NOT_FOUND) {
      return { meeting: null, noMeetingMessage: error.response.data?.detail ?? null }
    }
    throw new Error(FETCH_CURRENT_MEETING_ERROR, { cause: error })
  }
}

export const fetchCurrentMeeting = () => fetchAnnouncedMeeting(CURRENT_MEETING_PATH)

export const fetchPublicMeeting = () => fetchAnnouncedMeeting(PUBLIC_MEETING_PATH)

export const fetchNoActiveMeetingText = async () => {
  try {
    const response = await api.get(NO_ACTIVE_MEETING_TEXT_PATH)
    return response.data
  } catch (error) {
    throw new Error(FETCH_NO_ACTIVE_MEETING_TEXT_ERROR, { cause: error })
  }
}

export const createMeeting = async (meetingData) => {
  try {
    const response = await api.post(MEETINGS_PATH, meetingData)
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error), { cause: error })
  }
}

export const getMeetingDefaultTexts = async () => {
  const response = await api.get(DEFAULT_TEXTS_PATH)
  return response.data
}

export const fetchMeetings = async (phase) => {
  try {
    const response = await api.get(MEETINGS_PATH, { params: phase ? { phase } : {} })
    return response.data
  } catch (error) {
    throw new Error(FETCH_MEETINGS_ERROR, { cause: error })
  }
}

export const fetchMeeting = async (meetingId) => {
  try {
    const response = await api.get(getMeetingDetailPath(meetingId))
    return response.data
  } catch (error) {
    if (MEETING_NOT_FOUND_STATUSES.includes(error.response?.status)) return null
    throw new Error(FETCH_MEETING_ERROR, { cause: error })
  }
}

export const updateMeetingStatus = async (meetingId, status, notice = null) => {
  try {
    const response = await api.patch(`${MEETINGS_PATH}/${meetingId}/status`, notice ? { status, notice } : { status })
    return response.data
  } catch (error) {
    throw new Error(getServerMessage(error, UPDATE_MEETING_STATUS_ERROR), { cause: error })
  }
}

export const updateMeeting = async (meetingId, meetingData) => {
  try {
    const response = await api.patch(getMeetingDetailPath(meetingId), meetingData)
    return response.data
  } catch (error) {
    throw new Error(getServerMessage(error, UPDATE_MEETING_ERROR), { cause: error })
  }
}

export const deleteMeeting = async (meetingId) => {
  try {
    await api.delete(getMeetingDetailPath(meetingId))
  } catch (error) {
    throw new Error(getServerMessage(error, DELETE_MEETING_ERROR), { cause: error })
  }
}

export const fetchNoticeRecipientsCount = async () => {
  const response = await api.get(NOTICE_RECIPIENTS_PATH)
  return response.data.count
}
