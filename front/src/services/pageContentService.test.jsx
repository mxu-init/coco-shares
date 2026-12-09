import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchShareholderInfo } from './pageContentService'

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }))

vi.mock('./api', () => ({ default: { get: getMock } }))

const FETCH_SHAREHOLDER_INFO_ERROR =
  'No se ha podido cargar la información para los accionistas. Inténtelo de nuevo más tarde.'

const buildHttpError = (status) => ({ response: { status, data: { detail: 'Detalle del servidor' } } })

describe('pageContentService', () => {
  beforeEach(() => {
    getMock.mockReset()
  })

  it('requests the information for the shareholders', async () => {
    const shareholderInfo = { title: 'Información para los accionistas', body: 'Texto de prueba' }
    getMock.mockResolvedValue({ data: shareholderInfo })

    expect(await fetchShareholderInfo()).toEqual(shareholderInfo)
    expect(getMock).toHaveBeenCalledWith('/page-content/shareholder-info')
  })

  it('returns nothing when the text does not exist', async () => {
    getMock.mockRejectedValue(buildHttpError(404))

    expect(await fetchShareholderInfo()).toBeNull()
  })

  it('shows a generic message when the server fails', async () => {
    getMock.mockRejectedValue(buildHttpError(500))

    await expect(fetchShareholderInfo()).rejects.toThrow(FETCH_SHAREHOLDER_INFO_ERROR)
  })
})
