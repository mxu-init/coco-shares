import api from './api'

const NOT_FOUND = 404
const FETCH_CURRENT_MEETING_ERROR = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'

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