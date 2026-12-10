import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import NewUser from './NewUser'
import { createUser } from '../../services/userService'

vi.mock('../../services/userService', () => ({
  createUser: vi.fn(),
  resetUserPassword: vi.fn(),
}))

const buildCreatedUser = (activationEmailSent) => ({
  id: 9,
  first_name: 'Ana',
  email: 'ana.lopez@correo.es',
  activation_token: 'new-token',
  activation_email_sent: activationEmailSent,
})

const submitNewUser = () => {
  render(
    <MemoryRouter>
      <NewUser />
    </MemoryRouter>,
  )
  fireEvent.change(screen.getByLabelText(/^Nombre/), { target: { value: 'Ana' } })
  fireEvent.change(screen.getByLabelText(/Correo electrónico/), { target: { value: 'ana.lopez@correo.es' } })
  fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))
}

describe('NewUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('confirms that the activation link has been emailed', async () => {
    createUser.mockResolvedValue(buildCreatedUser(true))
    submitNewUser()

    expect(
      await screen.findByText('Usuario creado. Se ha enviado el enlace de activación a ana.lopez@correo.es.'),
    ).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows the activation link with a warning when the email fails', async () => {
    createUser.mockResolvedValue(buildCreatedUser(false))
    submitNewUser()

    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(screen.getByText(/No se ha podido enviar el correo de activación a ana.lopez@correo.es/)).toBeTruthy()
    expect(screen.getByLabelText('Enlace de activación').textContent).toContain('token=new-token')
  })
})
