import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadDocument } from './documentService'

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }))

vi.mock('./api', () => ({ default: { get: getMock } }))

const DOCUMENT = { id: 9, title: 'Orden del día' }
const PDF_BLOB = new Blob(['%PDF-1.7'], { type: 'application/pdf' })
const OBJECT_URL = 'blob:http://localhost/orden-del-dia'
const NOT_AVAILABLE_ERROR = 'El documento ya no está disponible.'
const DOWNLOAD_ERROR = 'No se ha podido descargar el documento. Inténtelo de nuevo más tarde.'

const buildHttpError = (status) => ({ response: { status, data: new Blob(['{"detail":"error"}']) } })

describe('downloadDocument', () => {
  let clickedLink

  beforeEach(() => {
    getMock.mockReset()
    clickedLink = null
    URL.createObjectURL = vi.fn(() => OBJECT_URL)
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
      clickedLink = { href: this.href, download: this.download }
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('requests the file of the document as a blob', async () => {
    getMock.mockResolvedValue({ data: PDF_BLOB })

    await downloadDocument(DOCUMENT)

    const [path, config] = getMock.mock.calls[0]
    expect(path).toBe('/documents/9/file')
    expect(config.responseType).toBe('blob')
  })

  it('saves the PDF named after the document and releases the temporary url', async () => {
    getMock.mockResolvedValue({ data: PDF_BLOB })

    await downloadDocument(DOCUMENT)

    expect(URL.createObjectURL).toHaveBeenCalledWith(PDF_BLOB)
    expect(clickedLink).toEqual({ href: OBJECT_URL, download: 'Orden del día.pdf' })
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL)
  })

  it('tells that the document is not available when the server answers 404', async () => {
    getMock.mockRejectedValue(buildHttpError(404))

    await expect(downloadDocument(DOCUMENT)).rejects.toThrow(NOT_AVAILABLE_ERROR)
    expect(clickedLink).toBeNull()
  })

  it.each([[500], [undefined]])('shows a generic message when the download fails with %s', async (status) => {
    getMock.mockRejectedValue(status ? buildHttpError(status) : new Error('Network Error'))

    await expect(downloadDocument(DOCUMENT)).rejects.toThrow(DOWNLOAD_ERROR)
    expect(clickedLink).toBeNull()
  })
})