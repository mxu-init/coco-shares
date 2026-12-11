import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBoardMember, deleteBoardMember, fetchBoardMembers, updateBoardMember } from './boardMemberService'

const { apiMock } = vi.hoisted(() => ({
  apiMock: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('./api', () => ({ default: apiMock }))

const BOARD_MEMBER_DATA = {
  full_name: 'Isabel Romero Pardo',
  position: 'Consejera',
  director_type: null,
  first_appointed_at: '2015-06-29',
  last_reelected_at: null,
}
const BOARD_MEMBER = { id: 4, ...BOARD_MEMBER_DATA }
const FETCH_ERROR = 'No se ha podido cargar el consejo de administración. Inténtelo de nuevo más tarde.'
const SAVE_ERROR = 'No se ha podido guardar el consejero. Inténtelo de nuevo más tarde.'
const DELETE_ERROR = 'No se ha podido eliminar el consejero. Inténtelo de nuevo más tarde.'
const NOT_FOUND_MESSAGE = 'Consejero no encontrado'

const apiError = (status, data) => Object.assign(new Error('Request failed'), { response: { status, data } })

describe('boardMemberService', () => {
  beforeEach(() => {
    Object.values(apiMock).forEach((method) => method.mockReset())
  })

  it('returns the board members', async () => {
    apiMock.get.mockResolvedValue({ data: [BOARD_MEMBER] })

    expect(await fetchBoardMembers()).toEqual([BOARD_MEMBER])
    expect(apiMock.get).toHaveBeenCalledWith('/board-members')
  })

  it('throws a generic error when the board members cannot be loaded', async () => {
    apiMock.get.mockRejectedValue(new Error('Network Error'))

    await expect(fetchBoardMembers()).rejects.toThrow(FETCH_ERROR)
  })

  it('creates a board member', async () => {
    apiMock.post.mockResolvedValue({ data: BOARD_MEMBER })

    expect(await createBoardMember(BOARD_MEMBER_DATA)).toEqual(BOARD_MEMBER)
    expect(apiMock.post).toHaveBeenCalledWith('/board-members', BOARD_MEMBER_DATA)
  })

  it('sends only the changes of a board member', async () => {
    apiMock.patch.mockResolvedValue({ data: BOARD_MEMBER })

    await updateBoardMember(BOARD_MEMBER.id, { position: 'Presidenta' })

    expect(apiMock.patch).toHaveBeenCalledWith('/board-members/4', { position: 'Presidenta' })
  })

  it('names the invalid fields when the API rejects the data', async () => {
    apiMock.post.mockRejectedValue(
      apiError(422, { detail: 'Los datos enviados no son válidos', errors: [{ loc: ['body', 'last_reelected_at'] }] }),
    )

    await expect(createBoardMember({})).rejects.toThrow('Revise estos campos: Última reelección.')
  })

  it('shows the API message when the board member does not exist', async () => {
    apiMock.patch.mockRejectedValue(apiError(404, { detail: NOT_FOUND_MESSAGE }))

    await expect(updateBoardMember(99, {})).rejects.toThrow(NOT_FOUND_MESSAGE)
  })

  it('throws a generic error when a board member cannot be saved', async () => {
    apiMock.post.mockRejectedValue(apiError(500, {}))

    await expect(createBoardMember({})).rejects.toThrow(SAVE_ERROR)
  })

  it('deletes a board member', async () => {
    apiMock.delete.mockResolvedValue({})

    await deleteBoardMember(BOARD_MEMBER.id)

    expect(apiMock.delete).toHaveBeenCalledWith('/board-members/4')
  })

  it('throws a generic error when a board member cannot be deleted', async () => {
    apiMock.delete.mockRejectedValue(new Error('Network Error'))

    await expect(deleteBoardMember(BOARD_MEMBER.id)).rejects.toThrow(DELETE_ERROR)
  })
})
