import api from './api'

const PAGE_CONTENTS_PATH = '/page-contents'
const SHAREHOLDER_INFO_PATH = `${PAGE_CONTENTS_PATH}/shareholder-info`
const AUDIT_FIRM_PATH = `${PAGE_CONTENTS_PATH}/audit-firm`
const NOT_FOUND = 404
const UNPROCESSABLE_CONTENT = 422
const FETCH_SHAREHOLDER_INFO_ERROR =
  'No se ha podido cargar la información para los accionistas. Inténtelo de nuevo más tarde.'
const FETCH_AUDIT_FIRM_ERROR = 'No se ha podido cargar la firma auditora. Inténtelo de nuevo más tarde.'
const FETCH_PAGE_CONTENTS_ERROR = 'No se han podido cargar los textos. Inténtelo de nuevo más tarde.'
const UPDATE_PAGE_CONTENT_ERROR = 'No se han podido guardar los cambios. Inténtelo de nuevo más tarde.'
const INVALID_PAGE_CONTENT_ERROR = 'Los textos no pueden estar vacíos.'

const getUpdateErrorMessage = (error) => {
  const status = error.response?.status
  if (status === NOT_FOUND) return error.response.data.detail
  if (status === UNPROCESSABLE_CONTENT) return INVALID_PAGE_CONTENT_ERROR
  return UPDATE_PAGE_CONTENT_ERROR
}

export const fetchShareholderInfo = async () => {
  try {
    const response = await api.get(SHAREHOLDER_INFO_PATH)
    return response.data
  } catch (error) {
    if (error.response?.status === NOT_FOUND) return null
    throw new Error(FETCH_SHAREHOLDER_INFO_ERROR, { cause: error })
  }
}

export const fetchAuditFirm = async () => {
  try {
    const response = await api.get(AUDIT_FIRM_PATH)
    return response.data
  } catch (error) {
    if (error.response?.status === NOT_FOUND) return null
    throw new Error(FETCH_AUDIT_FIRM_ERROR, { cause: error })
  }
}

export const fetchPageContents = async () => {
  try {
    const response = await api.get(PAGE_CONTENTS_PATH)
    return response.data
  } catch (error) {
    throw new Error(FETCH_PAGE_CONTENTS_ERROR, { cause: error })
  }
}

export const updatePageContent = async (pageKey, changes) => {
  try {
    const response = await api.patch(`${PAGE_CONTENTS_PATH}/${pageKey}`, changes)
    return response.data
  } catch (error) {
    throw new Error(getUpdateErrorMessage(error), { cause: error })
  }
}
