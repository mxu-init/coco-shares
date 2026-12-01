const SHAREHOLDER_ROLE = 'user'
const PDF_MIME_TYPE = 'application/pdf'
const PDF_EXTENSION = '.pdf'
const BYTES_PER_KILOBYTE = 1024
const BYTES_PER_MEGABYTE = BYTES_PER_KILOBYTE * 1024
const MAX_PDF_SIZE_IN_MEGABYTES = 50

export const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_IN_MEGABYTES * BYTES_PER_MEGABYTE
export const NOT_PDF_MESSAGE = 'El archivo debe ser un PDF.'
export const FILE_TOO_LARGE_MESSAGE = `El archivo supera el tamaño máximo permitido de ${MAX_PDF_SIZE_IN_MEGABYTES} MB.`
export const FILE_RULES_HINT = `Solo PDF · máximo ${MAX_PDF_SIZE_IN_MEGABYTES} MB`

const sizeFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 })

export const canSendRepresentationForm = (user) => user?.role === SHAREHOLDER_ROLE && Boolean(user?.shareholder)

const isPdf = (file) => file.type === PDF_MIME_TYPE || file.name.toLowerCase().endsWith(PDF_EXTENSION)

export const validatePdfFile = (file) => {
  if (!isPdf(file)) return NOT_PDF_MESSAGE
  if (file.size > MAX_PDF_SIZE_BYTES) return FILE_TOO_LARGE_MESSAGE
  return ''
}

export const formatFileSize = (bytes) => {
  if (bytes >= BYTES_PER_MEGABYTE) return `${sizeFormat.format(bytes / BYTES_PER_MEGABYTE)} MB`
  return `${sizeFormat.format(Math.max(1, Math.round(bytes / BYTES_PER_KILOBYTE)))} KB`
}
