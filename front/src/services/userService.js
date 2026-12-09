import api from './api'

const USERS_PATH = '/users'
const CONFLICT = 409
const UNPROCESSABLE_CONTENT = 422

const INVALID_DATA_ERROR = 'Los datos enviados no son válidos'
const FETCH_USERS_ERROR = 'No se ha podido cargar el listado de usuarios. Inténtelo de nuevo más tarde.'
const FETCH_USER_ERROR = 'No se ha podido cargar el usuario. Inténtelo de nuevo más tarde.'
const CREATE_USER_ERROR = 'No se ha podido crear el usuario. Inténtelo de nuevo más tarde.'
const UPDATE_USER_ERROR = 'No se han podido guardar los cambios. Inténtelo de nuevo más tarde.'
const UPDATE_STATUS_ERROR = 'No se ha podido cambiar el estado del usuario. Inténtelo de nuevo más tarde.'
const RESET_PASSWORD_ERROR = 'No se ha podido restablecer la contraseña. Inténtelo de nuevo más tarde.'
const DELETE_USER_ERROR = 'No se ha podido borrar el usuario. Inténtelo de nuevo más tarde.'

const getInvalidDataMessage = (detail) => (typeof detail === 'string' ? detail : INVALID_DATA_ERROR)

const getErrorMessage = (error, fallbackMessage) => {
  const status = error.response?.status
  if (status === CONFLICT) return error.response.data.detail
  if (status === UNPROCESSABLE_CONTENT) return getInvalidDataMessage(error.response.data?.detail)
  return fallbackMessage
}

const sendUserRequest = async (request, fallbackMessage) => {
  try {
    const response = await request()
    return response.data
  } catch (error) {
    throw new Error(getErrorMessage(error, fallbackMessage), { cause: error })
  }
}

const getUserPath = (userId) => `${USERS_PATH}/${userId}`

export const getUsers = (params) => sendUserRequest(() => api.get(USERS_PATH, { params }), FETCH_USERS_ERROR)

export const getUserById = (userId) => sendUserRequest(() => api.get(getUserPath(userId)), FETCH_USER_ERROR)

export const createUser = (userData) => sendUserRequest(() => api.post(USERS_PATH, userData), CREATE_USER_ERROR)

export const updateUser = (userId, userData) =>
  sendUserRequest(() => api.patch(getUserPath(userId), userData), UPDATE_USER_ERROR)

export const updateUserStatus = (userId, isActive) =>
  sendUserRequest(() => api.patch(`${getUserPath(userId)}/status`, { is_active: isActive }), UPDATE_STATUS_ERROR)

export const resetUserPassword = (userId) =>
  sendUserRequest(() => api.patch(`${getUserPath(userId)}/password`), RESET_PASSWORD_ERROR)

export const deleteUser = (userId) => sendUserRequest(() => api.delete(getUserPath(userId)), DELETE_USER_ERROR)
