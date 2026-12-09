import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteUser, getUserById, getUsers, updateUser, updateUserStatus } from './userService'

const { deleteMock, getMock, patchMock } = vi.hoisted(() => ({ deleteMock: vi.fn(), getMock: vi.fn(), patchMock: vi.fn() }))

vi.mock('./api', () => ({ default: { delete: deleteMock, get: getMock, patch: patchMock } }))

const LAST_ADMIN_MESSAGE = 'Debe quedar al menos un administrador activo'
const LEGAL_ENTITY_SHAREHOLDER_MESSAGE = 'Una persona jurídica debe tener ficha de accionista'

const buildHttpError = (status, detail) => ({ response: { status, data: { detail } } })

describe('userService', () => {
  beforeEach(() => {
    deleteMock.mockReset()
    getMock.mockReset()
    patchMock.mockReset()
  })

  it('requests the users page with the given filters', async () => {
    getMock.mockResolvedValue({ data: { items: [], total: 0, page: 1, size: 10 } })

    const usersPage = await getUsers({ page: 1, size: 10, role: 'admin' })

    expect(getMock).toHaveBeenCalledWith('/users', { params: { page: 1, size: 10, role: 'admin' } })
    expect(usersPage.total).toBe(0)
  })

  it('keeps the response status when a user cannot be loaded', async () => {
    getMock.mockRejectedValue(buildHttpError(404, 'Usuario no encontrado'))

    const error = await getUserById(99).catch((requestError) => requestError)

    expect(error.message).toBe('No se ha podido cargar el usuario. Inténtelo de nuevo más tarde.')
    expect(error.cause.response.status).toBe(404)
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

  it('shows the message of the server when the data breaks a rule', async () => {
    patchMock.mockRejectedValue(buildHttpError(422, LEGAL_ENTITY_SHAREHOLDER_MESSAGE))

    await expect(updateUser(3, {})).rejects.toThrow(LEGAL_ENTITY_SHAREHOLDER_MESSAGE)
  })

  it('shows a generic message for invalid data without a readable detail', async () => {
    patchMock.mockRejectedValue(buildHttpError(422, [{ loc: ['body', 'email'], msg: 'Field required' }]))

    await expect(updateUser(3, {})).rejects.toThrow('Los datos enviados no son válidos')
  })

  it('shows a generic message when the server fails', async () => {
    deleteMock.mockRejectedValue(buildHttpError(500, 'Internal Server Error'))

    await expect(deleteUser(3)).rejects.toThrow('No se ha podido borrar el usuario. Inténtelo de nuevo más tarde.')
  })
})
