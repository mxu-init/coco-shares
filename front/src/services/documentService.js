import api from './api'

const PERCENT = 100
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000
const DOWNLOAD_TIMEOUT_MS = 2 * 60 * 1000
const NOT_FOUND = 404
const UPLOAD_STATUSES_WITH_API_MESSAGE = [404, 413, 422]
const DELETE_STATUSES_WITH_API_MESSAGE = [404]
const UPLOAD_DOCUMENT_ERROR = 'No se ha podido subir el documento. Inténtelo de nuevo más tarde.'
const DELETE_DOCUMENT_ERROR = 'No se ha podido borrar el documento. Inténtelo de nuevo más tarde.'
const DOWNLOAD_DOCUMENT_ERROR = 'No se ha podido descargar el documento. Inténtelo de nuevo más tarde.'
const DOCUMENT_NOT_AVAILABLE_ERROR = 'El documento ya no está disponible.'
const PDF_EXTENSION = '.pdf'

const meetingDocumentsPath = (meetingId) => `/meetings/${meetingId}/documents`
const documentPath = (documentId) => `/documents/${documentId}`
const documentFilePath = (documentId) => `${documentPath(documentId)}/file`

const buildErrorMessage = (error, statusesWithApiMessage, fallbackMessage) => {
  const status = error.response?.status
  const detail = error.response?.data?.detail
  if (statusesWithApiMessage.includes(status) && typeof detail === 'string') return detail
  return fallbackMessage
}

const buildDownloadErrorMessage = (error) =>
  error.response?.status === NOT_FOUND ? DOCUMENT_NOT_AVAILABLE_ERROR : DOWNLOAD_DOCUMENT_ERROR

const buildDocumentFormData = ({ title, file }) => {
  const formData = new FormData()
  formData.append('title', title)
  formData.append('file', file)
  return formData
}

const toPercentage = ({ loaded, total }) => (total ? Math.round((loaded * PERCENT) / total) : 0)

export const saveFile = (blob, fileName) => {
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  link.click()
  URL.revokeObjectURL(objectUrl)
}

export const uploadDocument = async (meetingId, documentData, onProgress) => {
  try {
    const response = await api.post(meetingDocumentsPath(meetingId), buildDocumentFormData(documentData), {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: UPLOAD_TIMEOUT_MS,
      onUploadProgress: (progressEvent) => onProgress?.(toPercentage(progressEvent)),
    })
    return response.data
  } catch (error) {
    throw new Error(buildErrorMessage(error, UPLOAD_STATUSES_WITH_API_MESSAGE, UPLOAD_DOCUMENT_ERROR), { cause: error })
  }
}

export const deleteDocument = async (documentId) => {
  try {
    await api.delete(documentPath(documentId))
  } catch (error) {
    throw new Error(buildErrorMessage(error, DELETE_STATUSES_WITH_API_MESSAGE, DELETE_DOCUMENT_ERROR), { cause: error })
  }
}

export const downloadDocument = async ({ id, title }) => {
  try {
    const response = await api.get(documentFilePath(id), {
      responseType: 'blob',
      timeout: DOWNLOAD_TIMEOUT_MS,
    })
    saveFile(response.data, `${title}${PDF_EXTENSION}`)
  } catch (error) {
    throw new Error(buildDownloadErrorMessage(error), { cause: error })
  }
}