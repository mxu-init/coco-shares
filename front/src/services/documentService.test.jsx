import { beforeEach, describe, expect, it, vi } from 'vitest'
import { uploadDocument } from './documentService'

const { postMock } = vi.hoisted(() => ({ postMock: vi.fn() }))

vi.mock('./api', () => ({ default: { post: postMock } }))

const MEETING_ID = 4
const PDF_FILE = new File(['%PDF-1.7'], 'orden-del-dia.pdf', { type: 'application/pdf' })
const NOT_PDF_MESSAGE = 'El archivo debe ser un PDF'
const TOO_LARGE_MESSAGE = 'El archivo supera el tamaño máximo de 25 MB'
const UPLOAD_ERROR = 'No se ha podido subir el documento. Inténtelo de nuevo más tarde.'

const buildHttpError = (status, detail) => ({ response: { status, data: { detail } } })

describe('documentService', () => {
  beforeEach(() => {
    postMock.mockReset()
  })

  it('sends the title and the file as form data and returns the document', async () => {
    postMock.mockResolvedValue({ data: { id: 9, title: 'Orden del día' } })

    const document = await uploadDocument(MEETING_ID, { title: 'Orden del día', file: PDF_FILE })

    const [path, formData, config] = postMock.mock.calls[0]
    expect(path).toBe('/meetings/4/documents')
    expect(formData.get('title')).toBe('Orden del día')
    expect(formData.get('file').name).toBe('orden-del-dia.pdf')
    expect(config.headers['Content-Type']).toBe('multipart/form-data')
    expect(document).toEqual({ id: 9, title: 'Orden del día' })
  })

  it('reports the upload progress as a percentage', async () => {
    const onProgress = vi.fn()
    postMock.mockImplementation((path, formData, config) => {
      config.onUploadProgress({ loaded: 25, total: 100 })
      return Promise.resolve({ data: {} })
    })

    await uploadDocument(MEETING_ID, { title: 'Acta', file: PDF_FILE }, onProgress)

    expect(onProgress).toHaveBeenCalledWith(25)
  })

  it.each([
    [422, NOT_PDF_MESSAGE],
    [413, TOO_LARGE_MESSAGE],
  ])('shows the message of the server when it answers %i', async (status, message) => {
    postMock.mockRejectedValue(buildHttpError(status, message))

    await expect(uploadDocument(MEETING_ID, { title: 'Acta', file: PDF_FILE })).rejects.toThrow(message)
  })

  it('shows a generic message when the server fails', async () => {
    postMock.mockRejectedValue(buildHttpError(500, 'Internal Server Error'))

    await expect(uploadDocument(MEETING_ID, { title: 'Acta', file: PDF_FILE })).rejects.toThrow(UPLOAD_ERROR)
  })
})
