import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { logout, updateProfile } from '../../services/authService'
import Profile from './Profile'

vi.mock('../../services/authService', () => ({ logout: vi.fn(), updateProfile: vi.fn() }))

const PROFILE_PATH = '/profile'
const LOGIN_PATH = '/login'

const CURRENT_USER = {
  id: 2,
  role: 'user',
  person_type: 'individual',
  first_name: 'Luis',
  last_name: 'Martín López',
  tax_id: '11111111H',
  email: 'luis.martin@ejemplo.com',
  phone: '600000000',
  address: 'C/ Mayor 1, Madrid',
  is_active: true,
}

const UPDATED_USER = { ...CURRENT_USER, first_name: 'Lucía' }

const renderProfile = () => {
  const onProfileUpdated = vi.fn()
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[PROFILE_PATH]}>
        <Routes>
          <Route
            path={PROFILE_PATH}
            element={<Profile currentUser={CURRENT_USER} onProfileUpdated={onProfileUpdated} />}
          />
          <Route path={LOGIN_PATH} element={<h1>Iniciar sesión</h1>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
  return onProfileUpdated
}

const startEditing = () => fireEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))

describe('Profile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateProfile.mockResolvedValue(UPDATED_USER)
  })

  afterEach(cleanup)

  it('shows the profile details with the edit and logout actions', () => {
    renderProfile()

    expect(screen.getByText('Luis Martín López')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeTruthy()
  })

  it('opens the form and hides the details actions while editing', () => {
    renderProfile()

    startEditing()

    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cerrar sesión' })).toBeNull()
  })

  it('goes back to the details when the edition is cancelled', () => {
    renderProfile()
    startEditing()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByRole('button', { name: 'Editar perfil' })).toBeTruthy()
    expect(updateProfile).not.toHaveBeenCalled()
  })

  it('passes the saved user up and goes back to the details', async () => {
    const onProfileUpdated = renderProfile()
    startEditing()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByRole('button', { name: 'Editar perfil' })).toBeTruthy()
    expect(onProfileUpdated).toHaveBeenCalledWith(UPDATED_USER)
  })

  it('logs out and sends the user to the login page', () => {
    renderProfile()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(logout).toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
  })
})
