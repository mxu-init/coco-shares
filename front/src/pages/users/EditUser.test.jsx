import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import EditUser from './EditUser'
import { getUserById } from '../../api/usersApi'
import { updateUser } from '../../services/userService'

vi.mock('../../api/usersApi', () => ({ getUserById: vi.fn() }))
vi.mock('../../services/userService', () => ({ updateUser: vi.fn() }))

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

  it('fills the form with the current data of the user', async () => {
    renderEditUser()

    expect((await screen.findByLabelText(/^Nombre/)).value).toBe('Elena')
    expect(screen.getByLabelText(/^Correo electrónico/).value).toBe('elena.navarro@example.com')
    expect(screen.getByLabelText(/^Nº de acciones/).value).toBe('2240')
    expect(screen.getByRole('checkbox', { name: 'Tiene ficha de accionista' }).disabled).toBe(true)
  })

  it('saves the changes and goes back to the user detail', async () => {
    updateUser.mockResolvedValue(USER)
    renderEditUser()

    fireEvent.change(await screen.findByLabelText(/^Nombre/), { target: { value: 'Lucía' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Detalle del usuario')).toBeTruthy()
    expect(updateUser).toHaveBeenCalledWith(5, expect.objectContaining({ first_name: 'Lucía', last_name: 'Navarro Gil' }))
  })

  it('shows the error message when the changes are rejected', async () => {
    updateUser.mockRejectedValue(new Error(DUPLICATED_EMAIL_MESSAGE))
    renderEditUser()

    fireEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText(DUPLICATED_EMAIL_MESSAGE)).toBeTruthy()
  })
})
