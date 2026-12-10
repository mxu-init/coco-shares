import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import UserActions from './UserActions'
import { deleteUser, resetUserPassword, updateUserStatus } from '../../services/userService'

vi.mock('../../services/userService', () => ({
  deleteUser: vi.fn(),
  resetUserPassword: vi.fn(),
  updateUserStatus: vi.fn(),
}))

const EDIT_PATH = '/management/users/7/edit'
const SELF_DELETION_MESSAGE = 'No puede borrar su propio usuario'

const buildUser = (overrides = {}) => ({
  id: 7,
  first_name: 'Lucía',
  last_name: 'Gómez Pardo',
  email: 'lucia.gomez@example.com',
  is_active: true,
  ...overrides,
})

const renderActions = (user = buildUser()) => {
  const onUserChange = vi.fn()
  const onUserDeleted = vi.fn()
  render(
    <MemoryRouter>
      <UserActions user={user} editPath={EDIT_PATH} onUserChange={onUserChange} onUserDeleted={onUserDeleted} />
    </MemoryRouter>,
  )
  return { onUserChange, onUserDeleted }
}

const openDeleteDialog = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))
  return screen.getByRole('dialog')
}

describe('UserActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('links to the edit page', () => {
    renderActions()

    expect(screen.getByRole('link', { name: 'Editar' }).getAttribute('href')).toBe(EDIT_PATH)
  })

  it('deactivates an active user and sends back the updated user', async () => {
    const deactivatedUser = buildUser({ is_active: false })
    updateUserStatus.mockResolvedValue(deactivatedUser)
    const { onUserChange } = renderActions()

    fireEvent.click(screen.getByRole('button', { name: 'Desactivar' }))

    await vi.waitFor(() => expect(onUserChange).toHaveBeenCalledWith(deactivatedUser))
    expect(updateUserStatus).toHaveBeenCalledWith(7, false)
  })

  it('offers to activate an inactive user', async () => {
    updateUserStatus.mockResolvedValue(buildUser())
    renderActions(buildUser({ is_active: false }))

    fireEvent.click(screen.getByRole('button', { name: 'Activar' }))

    await vi.waitFor(() => expect(updateUserStatus).toHaveBeenCalledWith(7, true))
  })

  it('asks for confirmation and recommends deactivating before deleting', () => {
    renderActions()

    const dialog = openDeleteDialog()

    expect(within(dialog).getByText('¿Borrar a Lucía Gómez Pardo?')).toBeTruthy()
    expect(within(dialog).getByText(/Le recomendamos desactivarlo/)).toBeTruthy()
    expect(deleteUser).not.toHaveBeenCalled()
  })

  it('does not delete the user when the confirmation is cancelled', async () => {
    renderActions()

    fireEvent.click(within(openDeleteDialog()).getByRole('button', { name: 'Cancelar' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(deleteUser).not.toHaveBeenCalled()
  })

  it('deactivates instead of deleting when chosen in the confirmation', async () => {
    updateUserStatus.mockResolvedValue(buildUser({ is_active: false }))
    renderActions()

    fireEvent.click(within(openDeleteDialog()).getByRole('button', { name: 'Desactivar' }))

    await vi.waitFor(() => expect(updateUserStatus).toHaveBeenCalledWith(7, false))
    expect(deleteUser).not.toHaveBeenCalled()
  })

  it('deletes the user once confirmed', async () => {
    deleteUser.mockResolvedValue(undefined)
    const { onUserDeleted } = renderActions()

    fireEvent.click(within(openDeleteDialog()).getByRole('button', { name: 'Borrar' }))

    await vi.waitFor(() => expect(onUserDeleted).toHaveBeenCalled())
    expect(deleteUser).toHaveBeenCalledWith(7)
  })

  it('shows the error message returned when an action fails', async () => {
    deleteUser.mockRejectedValue(new Error(SELF_DELETION_MESSAGE))
    const { onUserDeleted } = renderActions()

    fireEvent.click(within(openDeleteDialog()).getByRole('button', { name: 'Borrar' }))

    expect(await screen.findByText(SELF_DELETION_MESSAGE)).toBeTruthy()
    expect(onUserDeleted).not.toHaveBeenCalled()
  })

  it('asks for confirmation before resetting the password', () => {
    renderActions()

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }))

    expect(within(screen.getByRole('dialog')).getByText(/dejará de funcionar/)).toBeTruthy()
    expect(resetUserPassword).not.toHaveBeenCalled()
  })

  it('does not reset the password when the confirmation is cancelled', async () => {
    renderActions()

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))

    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(resetUserPassword).not.toHaveBeenCalled()
  })

  it('does not allow resetting the password of an inactive user', () => {
    renderActions(buildUser({ is_active: false }))

    expect(screen.getByRole('button', { name: 'Restablecer contraseña' }).disabled).toBe(true)
  })

  it('shows the new activation link after confirming the password reset', async () => {
    resetUserPassword.mockResolvedValue({ activation_token: 'new-token' })
    renderActions()

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restablecer' }))

    expect(await screen.findByText('Contraseña restablecida')).toBeTruthy()
    expect(resetUserPassword).toHaveBeenCalledWith(7)
    expect(screen.getByLabelText('Enlace de activación').textContent).toContain('token=new-token')
  })

  it('confirms that the new link has been emailed after the password reset', async () => {
    resetUserPassword.mockResolvedValue({ activation_token: 'new-token', activation_email_sent: true })
    renderActions()

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restablecer' }))

    expect(
      await screen.findByText('Se ha enviado a lucia.gomez@example.com un enlace para elegir una nueva contraseña.'),
    ).toBeTruthy()
    expect(screen.queryByText('Contraseña restablecida')).toBeNull()
  })

  it('warns that the email failed when showing the link after the password reset', async () => {
    resetUserPassword.mockResolvedValue({ activation_token: 'new-token', activation_email_sent: false })
    renderActions()

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer contraseña' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Restablecer' }))

    expect(await screen.findByText(/No se ha podido enviar el correo a lucia.gomez@example.com/)).toBeTruthy()
  })
})
