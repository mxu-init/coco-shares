import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAuditFirm, fetchPageContents, fetchShareholderInfo, updatePageContent } from './pageContentService'

const { getMock, patchMock } = vi.hoisted(() => ({ getMock: vi.fn(), patchMock: vi.fn() }))

vi.mock('./api', () => ({ default: { get: getMock, patch: patchMock } }))

const FETCH_SHAREHOLDER_INFO_ERROR =
  'No se ha podido cargar la información para los accionistas. Inténtelo de nuevo más tarde.'

const FETCH_AUDIT_FIRM_ERROR = 'No se ha podido cargar la firma auditora. Inténtelo de nuevo más tarde.'
const FETCH_PAGE_CONTENTS_ERROR = 'No se han podido cargar los textos. Inténtelo de nuevo más tarde.'
const UPDATE_PAGE_CONTENT_ERROR = 'No se han podido guardar los cambios. Inténtelo de nuevo más tarde.'
const INVALID_PAGE_CONTENT_ERROR = 'Los textos no pueden estar vacíos.'

const buildHttpError = (status) => ({ response: { status, data: { detail: 'Detalle del servidor' } } })

describe('pageContentService', () => {
  beforeEach(() => {
    getMock.mockReset()
    patchMock.mockReset()
  })

  it('requests the information for the shareholders', async () => {
    const shareholderInfo = { title: 'Información para los accionistas', body: 'Texto de prueba' }
    getMock.mockResolvedValue({ data: shareholderInfo })

    expect(await fetchShareholderInfo()).toEqual(shareholderInfo)
    expect(getMock).toHaveBeenCalledWith('/page-contents/shareholder-info')
  })

  it('returns nothing when the text does not exist', async () => {
    getMock.mockRejectedValue(buildHttpError(404))

    expect(await fetchShareholderInfo()).toBeNull()
  })

  it('shows a generic message when the server fails', async () => {
    getMock.mockRejectedValue(buildHttpError(500))

    await expect(fetchShareholderInfo()).rejects.toThrow(FETCH_SHAREHOLDER_INFO_ERROR)
  })

  it('requests the audit firm', async () => {
    const auditFirm = { title: 'Firma auditora', body: 'AMS Asociados' }
    getMock.mockResolvedValue({ data: auditFirm })

    expect(await fetchAuditFirm()).toEqual(auditFirm)
    expect(getMock).toHaveBeenCalledWith('/page-contents/audit-firm')
  })

  it('returns nothing when the audit firm does not exist', async () => {
    getMock.mockRejectedValue(buildHttpError(404))

    expect(await fetchAuditFirm()).toBeNull()
  })

  it('shows a generic message when the audit firm cannot be loaded', async () => {
    getMock.mockRejectedValue(buildHttpError(500))

    await expect(fetchAuditFirm()).rejects.toThrow(FETCH_AUDIT_FIRM_ERROR)
  })

  it('lists the editable texts', async () => {
    const pageContents = [{ page_key: 'shareholder_info', title: 'Información', body: 'Texto' }]
    getMock.mockResolvedValue({ data: pageContents })

    expect(await fetchPageContents()).toEqual(pageContents)
    expect(getMock).toHaveBeenCalledWith('/page-contents')
  })

  it('shows a generic message when the texts cannot be listed', async () => {
    getMock.mockRejectedValue(buildHttpError(500))

    await expect(fetchPageContents()).rejects.toThrow(FETCH_PAGE_CONTENTS_ERROR)
  })

  it('saves the changes of a text', async () => {
    const savedText = { page_key: 'shareholder_info', title: 'Información', body: 'Texto nuevo' }
    patchMock.mockResolvedValue({ data: savedText })

    expect(await updatePageContent('shareholder_info', { body: 'Texto nuevo' })).toEqual(savedText)
    expect(patchMock).toHaveBeenCalledWith('/page-contents/shareholder_info', { body: 'Texto nuevo' })
  })

  it.each([
    [404, 'Detalle del servidor'],
    [422, INVALID_PAGE_CONTENT_ERROR],
    [500, UPDATE_PAGE_CONTENT_ERROR],
  ])('explains why a text could not be saved after a %i error', async (status, message) => {
    patchMock.mockRejectedValue(buildHttpError(status))

    await expect(updatePageContent('shareholder_info', { body: 'Texto nuevo' })).rejects.toThrow(message)
  })
})
