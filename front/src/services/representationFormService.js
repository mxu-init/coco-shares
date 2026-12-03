import api from './api'

const UPLOAD_TIMEOUT_MS = 120000
const STATUSES_WITH_API_MESSAGE = [404, 409, 413, 422, 502]
const SEND_REPRESENTATION_FORM_ERROR = 'No se ha podido enviar el boletín. Inténtelo de nuevo más tarde.'
const FETCH_MY_REPRESENTATION_FORM_ERROR =
  'No se ha podido cargar el estado de su boletín. Inténtelo de nuevo más tarde.'
const FETCH_RECEIVED_REPRESENTATION_FORMS_ERROR =
  'No se han podido cargar los boletines recibidos. Inténtelo de nuevo más tarde.'

const representationFormsPath = (meetingId) => `/meetings/${meetingId}/representation-forms`

const buildErrorMessage = (error, defaultMessage) => {
  const detail = error.response?.data?.detail
  if (STATUSES_WITH_API_MESSAGE.includes(error.response?.status) && typeof detail === 'string') return detail
  return defaultMessage
}

export const fetchReceivedRepresentationForms = async (meetingId) => {
  try {
    const response = await api.get(representationFormsPath(meetingId))
    return response.data
  } catch (error) {
    throw new Error(buildErrorMessage(error, FETCH_RECEIVED_REPRESENTATION_FORMS_ERROR), { cause: error })
  }
}

export const fetchMyRepresentationForm = async (meetingId) => {
  try {
    const response = await api.get(`${representationFormsPath(meetingId)}/me`)
    return response.data
  } catch (error) {
    throw new Error(buildErrorMessage(error, FETCH_MY_REPRESENTATION_FORM_ERROR), { cause: error })
  }
}

export const sendRepresentationForm = async (meetingId, file) => {
  const formData = new FormData()
  formData.append('file', file)
  try {
    const response = await api.post(representationFormsPath(meetingId), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: UPLOAD_TIMEOUT_MS,
    })
    return response.data
  } catch (error) {
    throw new Error(buildErrorMessage(error, SEND_REPRESENTATION_FORM_ERROR), { cause: error })
  }
}
