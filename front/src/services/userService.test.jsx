import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteUser, updateUser, updateUserStatus } from './userService'

const { deleteMock, patchMock } = vi.hoisted(() => ({ deleteMock: vi.fn(), patchMock: vi.fn() }))

vi.mock('./api', () => ({ default: { delete: deleteMock, patch: patchMock } }))

const LAST_ADMIN_MESSAGE = 'Debe quedar al menos un administrador activo'

const buildHttpError = (status, detail) => ({ response: { status, data: { detail } } })

describe('userService', () => {
  beforeEach(() => {
    deleteMock.mockReset()
    patchMock.mockReset()
  })

  it('sends the user changes and returns the updated user', async () => {
    patchMock.mockResolvedValue({ data: { id: 3, first_name: 'Ana' } })

    const updatedUser = await updateUser(3, { first_name: 'Ana' })

    expect(patchMock).toHaveBeenCalledWith('/users/3', { first_name: 'Ana' })
    expect(updatedUser).toEqual({ id: 3, first_name: 'Ana' })
  })

  it('sends the new status of the user', async () => {
    patchMock.mockResolvedValue({ data: { id: 3, is_active: false } })

    await updateUserStatus(3, false)

    expect(patchMock).toHaveBeenCalledWith('/users/3/status', { is_active: false })
  })

  it('shows the message of the server when an action is not allowed', async () => {
    deleteMock.mockRejectedValue(buildHttpError(409, LAST_ADMIN_MESSAGE))

    await expect(deleteUser(3)).rejects.toThrow(LAST_ADMIN_MESSAGE)
  })

  it('shows a generic message for invalid data', async () => {
    patchMock.mockRejectedValue(buildHttpError(422, 'Field required'))

    await expect(updateUser(3, {})).rejects.toThrow('Los datos enviados no son válidos')
  })

  it('shows a generic message when the server fails', async () => {
    deleteMock.mockRejectedValue(buildHttpError(500, 'Internal Server Error'))

    await expect(deleteUser(3)).rejects.toThrow('No se ha podido borrar el usuario. Inténtelo de nuevo más tarde.')
  })
})
