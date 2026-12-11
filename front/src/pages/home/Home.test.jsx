import { cleanup, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { fetchNoActiveMeetingText, fetchPublicMeeting } from '../../services/meetingService'
import Home from './Home'

vi.mock('../../services/meetingService', () => ({
  fetchPublicMeeting: vi.fn(),
  fetchNoActiveMeetingText: vi.fn(),
}))
vi.mock('./PrivateHome', () => ({ default: () => <p>Inicio con sesión</p> }))

const NOW = new Date('2026-11-20T10:00:00Z')
const LOGIN_PATH = '/login'
const ONLINE_URL = 'https://meet.example.com'
const LEGAL_TERMS = 'Marco legal de prueba'

const publicMeeting = {
  type: 'extraordinary',
  title: 'Junta General Extraordinaria 2026',
  published_at: '2026-11-13T10:00:00Z',
  announcement: 'Se convoca a los señores accionistas a la Junta General Extraordinaria.',
  calls: [
    { call_number: 1, starts_at: '2026-12-15T09:00:00Z', location: 'Av. de Europa 34, Madrid' },
    { call_number: 2, starts_at: '2026-12-16T09:00:00Z', location: null },
  ],
}

const NO_MEETING_HEADING = 'No hay ninguna junta convocada'
const NO_MEETING_STATEMENT =
  'A la fecha de hoy, el Consejo de Administración no ha convocado ninguna Junta General de Accionistas.'
const noMeetingText = {
  title: 'Anuncio público sin junta convocada',
  body: 'Antes de publicar en este portal cualquier Junta General de Accionistas, le enviaremos un correo electrónico.',
}

const renderHome = ({ currentUser = null, isLoadingUser = false } = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <Home currentUser={currentUser} isLoadingUser={isLoadingUser} />
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('Home public view', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    fetchPublicMeeting.mockResolvedValue({ meeting: publicMeeting, noMeetingMessage: null })
    fetchNoActiveMeetingText.mockResolvedValue(noMeetingText)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('waits for the session check before showing any view', () => {
    renderHome({ isLoadingUser: true })

    expect(screen.getByRole('progressbar', { name: 'Comprobando su sesión' })).toBeTruthy()
    expect(fetchPublicMeeting).not.toHaveBeenCalled()
  })

  it('shows the logged in home instead of the public announcement for a logged in user', () => {
    renderHome({ currentUser: { id: 1, role: 'user' } })

    expect(screen.getByText('Inicio con sesión')).toBeTruthy()
    expect(fetchPublicMeeting).not.toHaveBeenCalled()
  })

  it('shows a loading indicator while the announcement is being fetched', () => {
    fetchPublicMeeting.mockReturnValue(new Promise(() => {}))
    renderHome()

    expect(screen.getByRole('progressbar', { name: 'Cargando el anuncio' })).toBeTruthy()
  })

  it('shows the title, the type and the publication date of the current meeting', async () => {
    renderHome()

    expect(await screen.findByRole('heading', { name: 'Junta General Extraordinaria 2026' })).toBeTruthy()
    expect(screen.getByText('Junta extraordinaria · Publicada el 13 de noviembre de 2026')).toBeTruthy()
  })

  it('shows the days left until the first call', async () => {
    renderHome()

    expect(await screen.findByText('25')).toBeTruthy()
  })

  it('shows today when the first call is held today', async () => {
    vi.setSystemTime(new Date('2026-12-15T07:00:00Z'))
    renderHome()

    expect(await screen.findByText('Hoy')).toBeTruthy()
  })

  it('shows the date, time and place of each call in Madrid time', async () => {
    renderHome()

    expect(await screen.findByRole('heading', { name: '1.ª convocatoria' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '2.ª convocatoria' })).toBeTruthy()
    expect(screen.getAllByText('Martes, 15 de diciembre de 2026').length).toBeGreaterThan(0)
    expect(screen.getByText('Miércoles, 16 de diciembre de 2026')).toBeTruthy()
    expect(screen.getAllByText('Av. de Europa 34, Madrid').length).toBeGreaterThan(0)
  })

  it('shows the announcement text', async () => {
    renderHome()

    expect(await screen.findByRole('heading', { name: 'Texto del anuncio' })).toBeTruthy()
    expect(screen.getByText(publicMeeting.announcement)).toBeTruthy()
  })

  it('does not show documents, legal terms or online links', async () => {
    fetchPublicMeeting.mockResolvedValue({
      meeting: { ...publicMeeting, legal_terms: LEGAL_TERMS, documents: [{ id: 1, title: 'Orden del día' }] },
      noMeetingMessage: null,
    })
    renderHome()

    await screen.findByRole('heading', { name: 'Convocatorias' })
    expect(screen.queryByText(LEGAL_TERMS)).toBeNull()
    expect(screen.queryByText('Orden del día')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Documentación' })).toBeNull()
    expect(document.querySelector(`a[href="${ONLINE_URL}"]`)).toBeNull()
  })

  it('offers access to the login page', async () => {
    renderHome()

    expect((await screen.findByRole('link', { name: 'Iniciar sesión' })).getAttribute('href')).toBe(LOGIN_PATH)
  })

  it('shows the editable text under the fixed notice when there is no current meeting', async () => {
    fetchPublicMeeting.mockResolvedValue({ meeting: null, noMeetingMessage: noMeetingText.body })
    renderHome()

    expect(await screen.findByRole('heading', { name: NO_MEETING_HEADING })).toBeTruthy()
    expect(screen.getByText(NO_MEETING_STATEMENT)).toBeTruthy()
    expect(screen.getByText(noMeetingText.body)).toBeTruthy()
    expect(screen.queryByText(noMeetingText.title)).toBeNull()
    expect(screen.getByRole('link', { name: 'Iniciar sesión' }).getAttribute('href')).toBe(LOGIN_PATH)
    expect(screen.queryByRole('heading', { name: 'Convocatorias' })).toBeNull()
  })

  it('shows only the fixed notice when the editable text has no body', async () => {
    fetchPublicMeeting.mockResolvedValue({ meeting: null, noMeetingMessage: null })
    fetchNoActiveMeetingText.mockResolvedValue({ title: noMeetingText.title, body: '' })
    renderHome()

    expect(await screen.findByRole('heading', { name: NO_MEETING_HEADING })).toBeTruthy()
    expect(screen.getByText(NO_MEETING_STATEMENT)).toBeTruthy()
    expect(screen.queryByText(noMeetingText.body)).toBeNull()
  })

  it('shows the error message when the announcement cannot be loaded', async () => {
    const errorMessage = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
    fetchPublicMeeting.mockRejectedValue(new Error(errorMessage))
    renderHome()

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
  })
})
