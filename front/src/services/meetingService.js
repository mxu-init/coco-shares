import api from './api'

const NOT_FOUND = 404
const INVALID_DATA = 422
const FETCH_CURRENT_MEETING_ERROR = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
const FETCH_MEETINGS_ERROR = 'No se ha podido cargar el listado de juntas. Inténtelo de nuevo más tarde.'
const FETCH_MEETING_ERROR = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
const MEETING_NOT_FOUND_STATUSES = [NOT_FOUND, INVALID_DATA]

export const fetchCurrentMeeting = async () => {
  try {
    const response = await api.get('/meetings/current')
    return { meeting: response.data, noMeetingMessage: null }
  } catch (error) {
    if (error.response?.status === NOT_FOUND) {
      return { meeting: null, noMeetingMessage: error.response.data?.detail ?? null }
    }
    throw new Error(FETCH_CURRENT_MEETING_ERROR, { cause: error })
  }
}

export const fetchMeetings = async (phase) => {
  try {
    const response = await api.get('/meetings', { params: phase ? { phase } : {} })
    return response.data
  } catch (error) {
    throw new Error(FETCH_MEETINGS_ERROR, { cause: error })
  }
}

export const fetchMeeting = async (meetingId) => {
  try {
    const response = await api.get(`/meetings/${meetingId}`)
    return response.data
  } catch (error) {
    if (MEETING_NOT_FOUND_STATUSES.includes(error.response?.status)) return null
    throw new Error(FETCH_MEETING_ERROR, { cause: error })
  }
}
