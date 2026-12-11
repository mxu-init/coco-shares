import api from './api'
import { saveFile } from './documentService'

const AUDIT_REPORTS_PATH = '/audit-reports'
const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000
const DOWNLOAD_TIMEOUT_MS = 2 * 60 * 1000
const PERCENT = 100
const NOT_FOUND_STATUS = 404
const PAYLOAD_TOO_LARGE_STATUS = 413
const INVALID_DATA_STATUS = 422
const STATUSES_WITH_API_MESSAGE = [NOT_FOUND_STATUS, PAYLOAD_TOO_LARGE_STATUS, INVALID_DATA_STATUS]
const FETCH_AUDIT_REPORTS_ERROR = 'No se han podido cargar los informes de auditoría. Inténtelo de nuevo más tarde.'
const SAVE_AUDIT_REPORT_ERROR = 'No se ha podido guardar el informe. Inténtelo de nuevo más tarde.'
const DELETE_AUDIT_REPORT_ERROR = 'No se ha podido eliminar el informe. Inténtelo de nuevo más tarde.'
const DOWNLOAD_AUDIT_REPORT_ERROR = 'No se ha podido descargar el informe. Inténtelo de nuevo más tarde.'
const AUDIT_REPORT_NOT_AVAILABLE_ERROR = 'El informe ya no está disponible.'
const DOWNLOAD_NAME_PREFIX = 'Informe de auditoría'
const PDF_EXTENSION = '.pdf'
const AUDIT_REPORT_FIELD_LABELS = {
  fiscal_year: 'Ejercicio',
  auditor_name: 'Auditor',
  file: 'Archivo PDF',
}

const auditReportPath = (auditReportId) => `${AUDIT_REPORTS_PATH}/${auditReportId}`
const auditReportFilePath = (auditReportId) => `${auditReportPath(auditReportId)}/file`

const buildInvalidFieldsMessage = (fieldErrors = []) => {
  const labels = fieldErrors.map((fieldError) => AUDIT_REPORT_FIELD_LABELS[fieldError.loc?.at(-1)])
  const knownLabels = [...new Set(labels.filter(Boolean))]
  if (knownLabels.length === 0) return null
  return `Revise estos campos: ${knownLabels.join(', ')}.`
}

const buildAuditReportErrorMessage = (error, defaultMessage) => {
  const status = error.response?.status
  const responseData = error.response?.data
  if (!STATUSES_WITH_API_MESSAGE.includes(status)) return defaultMessage
  const invalidFieldsMessage = buildInvalidFieldsMessage(responseData?.errors)
  if (invalidFieldsMessage) return invalidFieldsMessage
  if (typeof responseData?.detail === 'string') return responseData.detail
  return defaultMessage
}

const buildDownloadErrorMessage = (error) =>
  error.response?.status === NOT_FOUND_STATUS ? AUDIT_REPORT_NOT_AVAILABLE_ERROR : DOWNLOAD_AUDIT_REPORT_ERROR

const buildAuditReportFormData = (auditReportData) => {
  const formData = new FormData()
  Object.entries(auditReportData).forEach(([field, value]) => formData.append(field, value))
  return formData
}

const toPercentage = ({ loaded, total }) => (total ? Math.round((loaded * PERCENT) / total) : 0)

const buildUploadConfig = (onProgress) => ({
  headers: { 'Content-Type': 'multipart/form-data' },
  timeout: UPLOAD_TIMEOUT_MS,
  onUploadProgress: (progressEvent) => onProgress?.(toPercentage(progressEvent)),
})

export const buildAuditReportDownloadName = (fiscalYear) => `${DOWNLOAD_NAME_PREFIX} ${fiscalYear}${PDF_EXTENSION}`

export const fetchAuditReports = async () => {
  try {
    const response = await api.get(AUDIT_REPORTS_PATH)
    return response.data
  } catch (error) {
    throw new Error(FETCH_AUDIT_REPORTS_ERROR, { cause: error })
  }
}

export const createAuditReport = async (auditReportData, onProgress) => {
  try {
    const response = await api.post(
      AUDIT_REPORTS_PATH,
      buildAuditReportFormData(auditReportData),
      buildUploadConfig(onProgress),
    )
    return response.data
  } catch (error) {
    throw new Error(buildAuditReportErrorMessage(error, SAVE_AUDIT_REPORT_ERROR), { cause: error })
  }
}

export const updateAuditReport = async (auditReportId, changes, onProgress) => {
  try {
    const response = await api.patch(
      auditReportPath(auditReportId),
      buildAuditReportFormData(changes),
      buildUploadConfig(onProgress),
    )
    return response.data
  } catch (error) {
    throw new Error(buildAuditReportErrorMessage(error, SAVE_AUDIT_REPORT_ERROR), { cause: error })
  }
}

export const deleteAuditReport = async (auditReportId) => {
  try {
    await api.delete(auditReportPath(auditReportId))
  } catch (error) {
    throw new Error(buildAuditReportErrorMessage(error, DELETE_AUDIT_REPORT_ERROR), { cause: error })
  }
}

export const downloadAuditReport = async ({ id, fiscal_year: fiscalYear }) => {
  try {
    const response = await api.get(auditReportFilePath(id), {
      responseType: 'blob',
      timeout: DOWNLOAD_TIMEOUT_MS,
    })
    saveFile(response.data, buildAuditReportDownloadName(fiscalYear))
  } catch (error) {
    throw new Error(buildDownloadErrorMessage(error), { cause: error })
  }
}
