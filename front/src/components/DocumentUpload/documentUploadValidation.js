const BYTES_PER_KILOBYTE = 1024
const BYTES_PER_MEGABYTE = 1024 * BYTES_PER_KILOBYTE
const MAX_FILE_SIZE_MEGABYTES = 25
const SIZE_FORMAT_OPTIONS = { maximumFractionDigits: 1 }
const TITLE_MAX_LENGTH = 255
const PDF_MIME_TYPE = 'application/pdf'
const PDF_EXTENSION = '.pdf'

export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MEGABYTES * BYTES_PER_MEGABYTE
export const REQUIRED_TITLE_MESSAGE = 'Introduzca el título del documento'
export const TITLE_TOO_LONG_MESSAGE = `El título no puede superar los ${TITLE_MAX_LENGTH} caracteres`
export const REQUIRED_FILE_MESSAGE = 'Seleccione un archivo PDF'
export const INVALID_FILE_TYPE_MESSAGE = 'El archivo no es un PDF válido'
export const FILE_TOO_LARGE_MESSAGE = `El archivo supera ${MAX_FILE_SIZE_MEGABYTES} MB`
export const FILE_RESTRICTIONS_TEXT = `Solo PDF, máximo ${MAX_FILE_SIZE_MEGABYTES} MB`
export const FILE_RESTRICTIONS_HINT = `Solo PDF · máximo ${MAX_FILE_SIZE_MEGABYTES} MB`

const isPdf = (file) => file.type === PDF_MIME_TYPE || file.name.toLowerCase().endsWith(PDF_EXTENSION)

export const validateFile = (file) => {
  if (!file) return REQUIRED_FILE_MESSAGE
  if (!isPdf(file)) return INVALID_FILE_TYPE_MESSAGE
  if (file.size > MAX_FILE_SIZE_BYTES) return FILE_TOO_LARGE_MESSAGE
  return ''
}

export const validateTitle = (title) => {
  const trimmedTitle = title.trim()
  if (!trimmedTitle) return REQUIRED_TITLE_MESSAGE
  if (trimmedTitle.length > TITLE_MAX_LENGTH) return TITLE_TOO_LONG_MESSAGE
  return ''
}

const formatNumber = (value) => value.toLocaleString('es-ES', SIZE_FORMAT_OPTIONS)

export const formatFileSize = (sizeInBytes) => {
  if (sizeInBytes < BYTES_PER_MEGABYTE) return `${formatNumber(Math.ceil(sizeInBytes / BYTES_PER_KILOBYTE))} KB`
  return `${formatNumber(sizeInBytes / BYTES_PER_MEGABYTE)} MB`
}
