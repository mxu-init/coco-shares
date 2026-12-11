import { validateFile } from '../DocumentUpload/documentUploadValidation'

const MIN_FISCAL_YEAR = 1900
const AUDITOR_NAME_MAX_LENGTH = 200
const FISCAL_YEAR_PATTERN = /^\d{4}$/

export const REQUIRED_FISCAL_YEAR_MESSAGE = 'Introduzca el ejercicio'
export const REQUIRED_AUDITOR_NAME_MESSAGE = 'Introduzca el nombre del auditor'
export const AUDITOR_NAME_TOO_LONG_MESSAGE =
  `El nombre del auditor no puede superar los ${AUDITOR_NAME_MAX_LENGTH} caracteres`

export const buildInvalidFiscalYearMessage = (currentYear) =>
  `Introduzca un año entre ${MIN_FISCAL_YEAR} y ${currentYear}`

const validateFiscalYear = (fiscalYear, currentYear) => {
  const text = fiscalYear.trim()
  if (!text) return REQUIRED_FISCAL_YEAR_MESSAGE
  const year = Number(text)
  const isValidYear = FISCAL_YEAR_PATTERN.test(text) && year >= MIN_FISCAL_YEAR && year <= currentYear
  return isValidYear ? '' : buildInvalidFiscalYearMessage(currentYear)
}

const validateAuditorName = (auditorName) => {
  const text = auditorName.trim()
  if (!text) return REQUIRED_AUDITOR_NAME_MESSAGE
  return text.length <= AUDITOR_NAME_MAX_LENGTH ? '' : AUDITOR_NAME_TOO_LONG_MESSAGE
}

const validateReportFile = (file, isFileRequired) => (file || isFileRequired ? validateFile(file) : '')

export const validateAuditReportForm = (values, { isFileRequired, currentYear }) => {
  const fieldErrors = {
    fiscal_year: validateFiscalYear(values.fiscal_year, currentYear),
    auditor_name: validateAuditorName(values.auditor_name),
    file: validateReportFile(values.file, isFileRequired),
  }
  return Object.fromEntries(Object.entries(fieldErrors).filter(([, message]) => message))
}

export const EMPTY_AUDIT_REPORT_FORM = { fiscal_year: '', auditor_name: '', file: null }

export const toAuditReportFormValues = (auditReport) => ({
  fiscal_year: String(auditReport.fiscal_year),
  auditor_name: auditReport.auditor_name,
  file: null,
})

export const buildAuditReportPayload = (values) => {
  const payload = { fiscal_year: values.fiscal_year.trim(), auditor_name: values.auditor_name.trim() }
  return values.file ? { ...payload, file: values.file } : payload
}

export const pickAuditReportChanges = (payload, auditReport) => {
  const originalValues = { fiscal_year: String(auditReport.fiscal_year), auditor_name: auditReport.auditor_name }
  return Object.fromEntries(Object.entries(payload).filter(([field, value]) => value !== originalValues[field]))
}
