import api from './api'

const SHAREHOLDER_INFO_PATH = '/page-content/shareholder-info'
const NOT_FOUND = 404
const FETCH_SHAREHOLDER_INFO_ERROR =
  'No se ha podido cargar la información para los accionistas. Inténtelo de nuevo más tarde.'

export const fetchShareholderInfo = async () => {
  try {
    const response = await api.get(SHAREHOLDER_INFO_PATH)
    return response.data
  } catch (error) {
    if (error.response?.status === NOT_FOUND) return null
    throw new Error(FETCH_SHAREHOLDER_INFO_ERROR, { cause: error })
  }
}
