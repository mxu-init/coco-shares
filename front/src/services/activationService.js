import api from './api'

const ACTIVATION_PATH = '/auth/activate'
const ACTIVATION_DETAILS_PATH = '/auth/activation-details'
const CONFLICT = 409
const UNPROCESSABLE_CONTENT = 422
const INVALID_ACTIVATION_ERROR =
  'No se ha podido activar la cuenta. El enlace puede haber caducado o ya se ha usado. Pida uno nuevo al administrador.'
const INVALID_PERSONAL_DATA_ERROR =
  'No se ha podido activar la cuenta. Revise sus datos, sobre todo el formato del NIF. Si todo es correcto, puede que el enlace haya caducado: pida uno nuevo al administrador.'
const ACTIVATION_ERROR = 'No se ha podido activar la cuenta. Inténtelo de nuevo más tarde.'

const getActivationErrorMessage = (error, hasPersonalData) => {
  const status = error.response?.status
  if (status === CONFLICT) return error.response.data.detail
  if (status !== UNPROCESSABLE_CONTENT) return ACTIVATION_ERROR
  return hasPersonalData ? INVALID_PERSONAL_DATA_ERROR : INVALID_ACTIVATION_ERROR
}

export const fetchActivationDetails = async (token) => {
  try {
    const response = await api.post(ACTIVATION_DETAILS_PATH, { token })
    return response.data
  } catch (error) {
    const message = error.response?.status === UNPROCESSABLE_CONTENT ? INVALID_ACTIVATION_ERROR : ACTIVATION_ERROR
    throw new Error(message, { cause: error })
  }
}

export const activateAccount = async (token, activationData) => {
  try {
    const response = await api.post(ACTIVATION_PATH, { token, ...activationData })
    return response.data
  } catch (error) {
    const hasPersonalData = 'tax_id' in activationData
    throw new Error(getActivationErrorMessage(error, hasPersonalData), { cause: error })
  }
}
