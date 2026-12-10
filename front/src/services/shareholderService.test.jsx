import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAllShareholders } from './shareholderService'

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }))

vi.mock('./api', () => ({ default: { get: getMock } }))

const MAX_PAGE_SIZE = 100
const FETCH_SHAREHOLDERS_ERROR =
  'No se ha podido cargar el listado de accionistas. Inténtelo de nuevo más tarde.'

const buildShareholders = (count, firstId = 1) =>
  Array.from({ length: count }, (_, index) => ({ id: firstId + index }))

const buildPageResponse = (items, total) => ({ data: { items, total, page: 1, size: MAX_PAGE_SIZE } })

describe('shareholderService', () => {
  beforeEach(() => {
    getMock.mockReset()
  })

  it('requests one page when all shareholders fit in it', async () => {
    const shareholders = buildShareholders(2)
    getMock.mockResolvedValue(buildPageResponse(shareholders, 2))

    expect(await fetchAllShareholders()).toEqual(shareholders)
    expect(getMock).toHaveBeenCalledTimes(1)
    expect(getMock).toHaveBeenCalledWith('/shareholders', { params: { page: 1, size: MAX_PAGE_SIZE } })
  })

  it('requests the next pages until it has all the shareholders', async () => {
    const firstPage = buildShareholders(MAX_PAGE_SIZE)
    const secondPage = buildShareholders(5, MAX_PAGE_SIZE + 1)
    getMock
      .mockResolvedValueOnce(buildPageResponse(firstPage, MAX_PAGE_SIZE + 5))
      .mockResolvedValueOnce(buildPageResponse(secondPage, MAX_PAGE_SIZE + 5))

    expect(await fetchAllShareholders()).toEqual([...firstPage, ...secondPage])
    expect(getMock).toHaveBeenLastCalledWith('/shareholders', { params: { page: 2, size: MAX_PAGE_SIZE } })
  })

  it('stops when a page comes back empty', async () => {
    getMock.mockResolvedValue(buildPageResponse([], 3))

    expect(await fetchAllShareholders()).toEqual([])
    expect(getMock).toHaveBeenCalledTimes(1)
  })

  it('throws a generic error when the shareholders cannot be loaded', async () => {
    getMock.mockRejectedValue(new Error('Network Error'))

    await expect(fetchAllShareholders()).rejects.toThrow(FETCH_SHAREHOLDERS_ERROR)
  })
})
