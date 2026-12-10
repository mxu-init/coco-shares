import { cleanup, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import theme from './theme'
import { fetchCurrentUser } from './services/authService'
import { saveToken } from './services/sessionService'
import { fetchAllShareholders } from './services/shareholderService'

vi.mock('./services/authService', () => ({ fetchCurrentUser: vi.fn(), login: vi.fn() }))
vi.mock('./services/shareholderService', () => ({ fetchAllShareholders: vi.fn() }))

const SHAREHOLDERS_PATH = '/shareholders'
const USERS_MANAGEMENT_PATH = '/management/users'
const CURRENT_USER = { id: 1, first_name: 'Luis', last_name: 'Martín López', role: 'user' }
const MANAGER_USER = { id: 2, first_name: 'Marta', last_name: 'Ruiz Sanz', role: 'manager' }

const renderApp = (path) =>
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('App', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
    fetchAllShareholders.mockResolvedValue([])
  })

  afterEach(cleanup)

  it('sends visitors who open a private page to the login page', async () => {
    renderApp(SHAREHOLDERS_PATH)

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeTruthy()
    expect(fetchAllShareholders).not.toHaveBeenCalled()
  })

  it('shows the private page and the user details to logged in users', async () => {
    saveToken('abc123')
    fetchCurrentUser.mockResolvedValue(CURRENT_USER)

    renderApp(SHAREHOLDERS_PATH)

    expect(await screen.findByRole('heading', { name: 'Accionariado' })).toBeTruthy()
    expect(screen.getByText('Luis Martín López')).toBeTruthy()
  })

  it('sends a manager who opens the users management to the access denied page', async () => {
    saveToken('abc123')
    fetchCurrentUser.mockResolvedValue(MANAGER_USER)

    renderApp(USERS_MANAGEMENT_PATH)

    expect(await screen.findByRole('heading', { name: 'Acceso denegado' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Usuarios' })).toBeNull()
  })
})
