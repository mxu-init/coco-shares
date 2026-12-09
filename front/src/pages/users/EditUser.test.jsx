import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import EditUser from './EditUser'
import { getUserById, updateUser } from '../../services/userService'

vi.mock('../../services/userService', () => ({ getUserById: vi.fn(), updateUser: vi.fn() }))

const DUPLICATED_EMAIL_MESSAGE = 'Ya existe un usuario con ese email'

const USER = {
  id: 5,
  role: 'user',
  person_type: 'individual',
  first_name: 'Elena',
  last_name: 'Navarro Gil',
  tax_id: '12345678Z',
  email: 'elena.navarro@example.com',
  phone: '600000000',
  address: 'Calle Mayor 1',
  is_active: true,
  shareholder: {
    shares_count: 2240,
    shares_percentage: '1.7200',
    share_capital: '2240.00',
    representative_name: null,
    representative_tax_id: null,
  },
}

const renderEditUser = () =>
  render(
    <MemoryRouter initialEntries={['/management/users/5/edit']}>
      <Routes>
        <Route path="/management/users/:userId/edit" element={<EditUser />} />
        <Route path="/management/users/:userId" element={<p>Detalle del usuario</p>} />
      </Routes>
    </MemoryRouter>,
  )

describe('EditUser', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserById.mockResolvedValue(USER)
  })

  afterEach(cleanup)

  it('fills the form with the current personal data of the user', async () => {
    renderEditUser()

    expect((await screen.findByLabelText(/^Nombre/)).value).toBe('Elena')
    expect(screen.getByLabelText(/^Correo electrónico/).value).toBe('elena.navarro@example.com')
  })

  it('leaves the shareholder record out of the edition form', async () => {
    renderEditUser()

    await screen.findByLabelText(/^Nombre/)

    expect(screen.queryByRole('checkbox', { name: 'Tiene ficha de accionista' })).toBeNull()
    expect(screen.queryByLabelText(/^Nº de acciones/)).toBeNull()
  })

  it('keeps the phone and the address required for a shareholder', async () => {
    renderEditUser()

    expect((await screen.findByLabelText(/^Teléfono/)).required).toBe(true)
    expect(screen.getByLabelText(/^Dirección/).required).toBe(true)
  })

  it('only offers legal entity to a shareholder with a representative', async () => {
    renderEditUser()

    expect((await screen.findByLabelText('Persona jurídica')).disabled).toBe(true)
  })

  it('offers legal entity once the shareholder record has a representative', async () => {
    getUserById.mockResolvedValue({
      ...USER,
      shareholder: { ...USER.shareholder, representative_name: 'Carmen Ortiz Ruiz' },
    })
    renderEditUser()

    expect((await screen.findByLabelText('Persona jurídica')).disabled).toBe(false)
  })

  it('saves the changes and goes back to the user detail', async () => {
    updateUser.mockResolvedValue(USER)
    renderEditUser()

    fireEvent.change(await screen.findByLabelText(/^Nombre/), { target: { value: 'Lucía' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Detalle del usuario')).toBeTruthy()
    const [, userData] = updateUser.mock.calls[0]
    expect(userData).toMatchObject({ first_name: 'Lucía', last_name: 'Navarro Gil' })
    expect(userData).not.toHaveProperty('shareholder')
  })

  it('shows the error message when the changes are rejected', async () => {
    updateUser.mockRejectedValue(new Error(DUPLICATED_EMAIL_MESSAGE))
    renderEditUser()

    fireEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText(DUPLICATED_EMAIL_MESSAGE)).toBeTruthy()
  })
})
