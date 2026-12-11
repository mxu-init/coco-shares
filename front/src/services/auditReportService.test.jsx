import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAuditReport,
  deleteAuditReport,
  downloadAuditReport,
  fetchAuditReports,
  updateAuditReport,
} from './auditReportService'

const { apiMock } = vi.hoisted(() => ({
  apiMock: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('./api', () => ({ default: apiMock }))

const AUDIT_REPORT = {
  id: 4,
  fiscal_year: 2024,
  auditor_name: 'Laura Méndez Ruiz',
  uploaded_at: '2025-05-02T10:00:00Z',
}
const PDF_FILE = new File(['%PDF-1.7'], 'informe.pdf', { type: 'application/pdf' })
const PDF_BLOB = new Blob(['%PDF-1.7'], { type: 'application/pdf' })
const OBJECT_URL = 'blob:http://localhost/informe'
const FETCH_ERROR = 'No se han podido cargar los informes de auditoría. Inténtelo de nuevo más tarde.'
const SAVE_ERROR = 'No se ha podido guardar el informe. Inténtelo de nuevo más tarde.'
const DELETE_ERROR = 'No se ha podido eliminar el informe. Inténtelo de nuevo más tarde.'
const DOWNLOAD_ERROR = 'No se ha podido descargar el informe. Inténtelo de nuevo más tarde.'

const apiError = (status, data) => Object.assign(new Error('Request failed'), { response: { status, data } })

const formDataEntries = (formData) => Object.fromEntries(formData.entries())

describe('auditReportService', () => {
  beforeEach(() => {
    Object.values(apiMock).forEach((method) => method.mockReset())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns the audit reports', async () => {
    apiMock.get.mockResolvedValue({ data: [AUDIT_REPORT] })

    expect(await fetchAuditReports()).toEqual([AUDIT_REPORT])
    expect(apiMock.get).toHaveBeenCalledWith('/audit-reports')
  })

  it('throws a generic error when the audit reports cannot be loaded', async () => {
    apiMock.get.mockRejectedValue(new Error('Network Error'))

    await expect(fetchAuditReports()).rejects.toThrow(FETCH_ERROR)
  })

  it('creates an audit report as multipart form data and reports the progress', async () => {
    apiMock.post.mockResolvedValue({ data: AUDIT_REPORT })
    const onProgress = vi.fn()

    const auditReportData = { fiscal_year: '2024', auditor_name: 'Laura Méndez Ruiz', file: PDF_FILE }

    const result = await createAuditReport(auditReportData, onProgress)

    const [path, formData, config] = apiMock.post.mock.calls[0]
    expect(result).toEqual(AUDIT_REPORT)
    expect(path).toBe('/audit-reports')
    expect(formDataEntries(formData)).toEqual(auditReportData)
    config.onUploadProgress({ loaded: 50, total: 200 })
    expect(onProgress).toHaveBeenCalledWith(25)
  })

  it('edits only the given fields of an audit report', async () => {
    apiMock.patch.mockResolvedValue({ data: AUDIT_REPORT })

    await updateAuditReport(4, { auditor_name: 'Marta León Gil' })

    const [path, formData] = apiMock.patch.mock.calls[0]
    expect(path).toBe('/audit-reports/4')
    expect(formDataEntries(formData)).toEqual({ auditor_name: 'Marta León Gil' })
  })

  it.each([
    [413, { detail: 'El archivo supera el tamaño máximo de 25 MB' }, 'El archivo supera el tamaño máximo de 25 MB'],
    [422, { detail: 'El archivo debe ser un PDF' }, 'El archivo debe ser un PDF'],
    [404, { detail: 'Informe de auditoría no encontrado' }, 'Informe de auditoría no encontrado'],
    [
      422,
      { detail: 'Los datos enviados no son válidos', errors: [{ loc: ['body', 'fiscal_year'] }] },
      'Revise estos campos: Ejercicio.',
    ],
    [500, { detail: 'Internal error' }, SAVE_ERROR],
  ])('turns a %s response into a readable message when saving', async (status, data, message) => {
    apiMock.post.mockRejectedValue(apiError(status, data))

    await expect(createAuditReport({ fiscal_year: '2024' })).rejects.toThrow(message)
  })

  it('deletes an audit report', async () => {
    apiMock.delete.mockResolvedValue({})

    await deleteAuditReport(4)

    expect(apiMock.delete).toHaveBeenCalledWith('/audit-reports/4')
  })

  it('throws a generic error when an audit report cannot be deleted', async () => {
    apiMock.delete.mockRejectedValue(apiError(500, {}))

    await expect(deleteAuditReport(4)).rejects.toThrow(DELETE_ERROR)
  })

  it('saves the PDF named after the fiscal year', async () => {
    let clickedLink = null
    URL.createObjectURL = vi.fn(() => OBJECT_URL)
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clickedLink = { href: this.href, download: this.download }
    })
    apiMock.get.mockResolvedValue({ data: PDF_BLOB })

    await downloadAuditReport(AUDIT_REPORT)

    const [path, config] = apiMock.get.mock.calls[0]
    expect(path).toBe('/audit-reports/4/file')
    expect(config.responseType).toBe('blob')
    expect(clickedLink).toEqual({ href: OBJECT_URL, download: 'Informe de auditoría 2024.pdf' })
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL)
  })

  it.each([
    [404, 'El informe ya no está disponible.'],
    [500, DOWNLOAD_ERROR],
  ])('turns a %s response into a readable message when downloading', async (status, message) => {
    apiMock.get.mockRejectedValue(apiError(status, new Blob(['{}'])))

    await expect(downloadAuditReport(AUDIT_REPORT)).rejects.toThrow(message)
  })
})
