import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCurrentUser, login, logout, updateProfile } from './authService'
import { getToken, saveToken } from './sessionService'

const { getMock, patchMock, postMock } = vi.hoisted(() => ({ getMock: vi.fn(), patchMock: vi.fn(), postMock: vi.fn() }))

vi.mock('axios', () => ({
  default: { create: () => ({ post: postMock }) },
}))

vi.mock('./api', () => ({ default: { get: getMock, patch: patchMock } }))

const INVALID_CREDENTIALS_MESSAGE = 'Email o contraseña incorrectos'
const CURRENT_USER = { id: 1, first_name: 'Ana', last_name: 'García', role: 'user' }
const PROFILE_CHANGES = { first_name: 'Lucía' }
const DUPLICATED_TAX_ID_MESSAGE = 'Ya existe un usuario con ese NIF'

const apiError = (status, data) => Object.assign(new Error('Request failed'), { response: { status, data } })

describe('authService', () => {
  beforeEach(() => {
    localStorage.clear()
    postMock.mockReset()
    getMock.mockReset()
    patchMock.mockReset()
  })

  it('sends the credentials as form data and saves the token', async () => {
    postMock.mockResolvedValue({ data: { access_token: 'abc123', token_type: 'bearer' } })

    await login(' ana@example.com ', 'Password123')

    const [path, credentials] = postMock.mock.calls[0]
    expect(path).toBe('/auth/token')
    expect(credentials.get('username')).toBe('ana@example.com')
    expect(credentials.get('password')).toBe('Password123')
    expect(getToken()).toBe('abc123')
  })

  it('throws the API message when the credentials are wrong', async () => {
    postMock.mockRejectedValue({ response: { status: 401, data: { detail: INVALID_CREDENTIALS_MESSAGE } } })

    await expect(login('ana@example.com', 'WrongPass123')).rejects.toThrow(INVALID_CREDENTIALS_MESSAGE)
    expect(getToken()).toBeNull()
  })

  it('throws a generic message when the API is not available', async () => {
    postMock.mockRejectedValue(new Error('Network Error'))

    await expect(login('ana@example.com', 'Password123')).rejects.toThrow(
      'No se ha podido iniciar sesión. Inténtelo de nuevo más tarde.',
    )
  })

  it('clears the session on logout', () => {
    saveToken('abc123')

    logout()

    expect(getToken()).toBeNull()
  })

  it('fetches the current user from /auth/me', async () => {
    getMock.mockResolvedValue({ data: CURRENT_USER })

    await expect(fetchCurrentUser()).resolves.toEqual(CURRENT_USER)
    expect(getMock).toHaveBeenCalledWith('/auth/me', { skipLoginRedirect: true })
  })

  it('throws a clear message when the current user cannot be loaded', async () => {
    getMock.mockRejectedValue(new Error('Network Error'))

    await expect(fetchCurrentUser()).rejects.toThrow(
      'No se han podido cargar los datos de su sesión. Inténtelo de nuevo más tarde.',
    )
  })

  it('sends the profile changes to /auth/me and returns the saved user', async () => {
    patchMock.mockResolvedValue({ data: { ...CURRENT_USER, ...PROFILE_CHANGES } })

    await expect(updateProfile(PROFILE_CHANGES)).resolves.toEqual({ ...CURRENT_USER, ...PROFILE_CHANGES })
    expect(patchMock).toHaveBeenCalledWith('/auth/me', PROFILE_CHANGES)
  })

  it('throws the API message when the profile data is duplicated', async () => {
    patchMock.mockRejectedValue(apiError(409, { detail: DUPLICATED_TAX_ID_MESSAGE }))

    await expect(updateProfile(PROFILE_CHANGES)).rejects.toThrow(DUPLICATED_TAX_ID_MESSAGE)
  })

  it('throws a clear message when the profile data is not valid', async () => {
    patchMock.mockRejectedValue(apiError(422, { detail: 'Los datos enviados no son válidos' }))

    await expect(updateProfile(PROFILE_CHANGES)).rejects.toThrow(
      'Los datos no son válidos. Compruebe que el NIF corresponde al tipo de persona.',
    )
  })

  it('throws a generic message when the profile cannot be saved', async () => {
    patchMock.mockRejectedValue(new Error('Network Error'))

    await expect(updateProfile(PROFILE_CHANGES)).rejects.toThrow(
      'No se han podido guardar los cambios. Inténtelo de nuevo más tarde.',
    )
  })
})
