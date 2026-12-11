import { cleanup, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { fetchCurrentMeeting } from '../../services/meetingService'
import { fetchShareholderInfo } from '../../services/pageContentService'
import { fetchMyRepresentationForm } from '../../services/representationFormService'
import PrivateHome from './PrivateHome'

vi.mock('../../services/meetingService', () => ({ fetchCurrentMeeting: vi.fn() }))
vi.mock('../../services/pageContentService', () => ({ fetchShareholderInfo: vi.fn() }))
vi.mock('../../services/representationFormService', () => ({ fetchMyRepresentationForm: vi.fn() }))

const NOW = new Date('2026-11-20T10:00:00Z')
const MEETINGS_PATH = '/meetings'
const EDIT_SHAREHOLDER_INFO_PATH = '/management/texts#shareholder_info'

const shareholder = { id: 2, first_name: 'Ana', last_name: 'Martín', role: 'user', shareholder: { id: 7 } }
const admin = { id: 1, first_name: 'Luis', last_name: 'Gómez', role: 'admin', shareholder: null }
const manager = { id: 3, first_name: 'Eva', last_name: 'Ruiz', role: 'manager', shareholder: null }

const currentMeeting = {
  id: 3,
  type: 'ordinary',
  title: 'Junta General Ordinaria 2026',
  calls: [
    { call_number: 1, starts_at: '2026-12-15T09:00:00Z', location: 'Av. de Europa 34, Madrid' },
    { call_number: 2, starts_at: '2026-12-16T09:00:00Z', location: null },
  ],
  documents: [],
}

const pendingForm = { status: null, sent_at: null, deadline: '2026-12-15T09:00:00Z', can_submit: true }
const sentForm = { status: 'sent', sent_at: '2026-11-18T10:00:00Z', deadline: '2026-12-15T09:00:00Z', can_submit: false }

const shareholderInfo = {
  title: 'Información para los accionistas',
  body: 'Puede contactar con la sociedad para cualquier consulta sobre la junta.',
}

const renderPrivateHome = (currentUser = shareholder) =>
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <PrivateHome currentUser={currentUser} />
      </MemoryRouter>
    </ThemeProvider>,
  )

const getLinkPath = (name) => screen.getByRole('link', { name }).getAttribute('href')

describe('PrivateHome', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    fetchCurrentMeeting.mockResolvedValue({ meeting: currentMeeting, noMeetingMessage: null })
    fetchMyRepresentationForm.mockResolvedValue(pendingForm)
    fetchShareholderInfo.mockResolvedValue(shareholderInfo)
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('greets the user by name with the date of today', async () => {
    renderPrivateHome()

    expect(screen.getByRole('heading', { name: 'Hola, Ana' })).toBeTruthy()
    expect(screen.getByText('Viernes, 20 de noviembre de 2026')).toBeTruthy()
    await screen.findByRole('heading', { name: currentMeeting.title })
  })

  it('shows a loading indicator while the next meeting is being fetched', () => {
    fetchCurrentMeeting.mockReturnValue(new Promise(() => {}))
    renderPrivateHome()

    expect(screen.getByRole('progressbar', { name: 'Cargando la próxima junta' })).toBeTruthy()
  })

  it('shows the next meeting with its date, time, place and days left', async () => {
    renderPrivateHome()

    expect(await screen.findByRole('heading', { name: currentMeeting.title })).toBeTruthy()
    expect(screen.getByText('25')).toBeTruthy()
    expect(screen.getByText('Martes, 15 de diciembre de 2026')).toBeTruthy()
    expect(screen.getByText('10:00 h · 1.ª convocatoria')).toBeTruthy()
    expect(screen.getByText('Av. de Europa 34, Madrid')).toBeTruthy()
  })

  it('invites a shareholder to send the representation form while it is pending', async () => {
    renderPrivateHome()

    expect((await screen.findByRole('link', { name: 'Enviar boletín' })).getAttribute('href')).toBe(MEETINGS_PATH)
    expect(screen.queryByRole('link', { name: 'Ver documentación' })).toBeNull()
    expect(fetchMyRepresentationForm).toHaveBeenCalledWith(currentMeeting.id)
  })

  it('leads a shareholder to the documentation once the form has been sent', async () => {
    fetchMyRepresentationForm.mockResolvedValue(sentForm)
    renderPrivateHome()

    expect((await screen.findByRole('link', { name: 'Ver documentación' })).getAttribute('href')).toBe(MEETINGS_PATH)
    expect(screen.queryByRole('link', { name: 'Enviar boletín' })).toBeNull()
  })

  it('shows the status of the representation form in its quick link', async () => {
    fetchMyRepresentationForm.mockResolvedValue(sentForm)
    renderPrivateHome()

    const formLink = await screen.findByRole('link', { name: /Boletín de representación/ })
    await screen.findByRole('link', { name: 'Ver documentación' })
    expect(formLink.textContent).toContain('Enviado')
  })

  it('leads managers to the documentation without loading a representation form', async () => {
    renderPrivateHome(admin)

    expect(await screen.findByRole('link', { name: 'Ver documentación' })).toBeTruthy()
    expect(fetchMyRepresentationForm).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: /Boletín de representación/ })).toBeTruthy()
    expect(screen.queryByText('Pendiente')).toBeNull()
  })

  it('shows a notice when there is no current meeting', async () => {
    fetchCurrentMeeting.mockResolvedValue({ meeting: null, noMeetingMessage: null })
    renderPrivateHome()

    expect(await screen.findByRole('heading', { name: 'No hay ninguna junta convocada' })).toBeTruthy()
    expect(fetchMyRepresentationForm).not.toHaveBeenCalled()
    expect(screen.queryByRole('link', { name: 'Enviar boletín' })).toBeNull()
  })

  it('shows the error message when the next meeting cannot be loaded', async () => {
    const errorMessage = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
    fetchCurrentMeeting.mockRejectedValue(new Error(errorMessage))
    renderPrivateHome()

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
  })

  it('shows the information for the shareholders from the editable texts', async () => {
    renderPrivateHome()

    expect(await screen.findByRole('heading', { name: shareholderInfo.title })).toBeTruthy()
    expect(screen.getByText(shareholderInfo.body)).toBeTruthy()
  })

  it.each([
    ['an admin', admin],
    ['a manager', manager],
  ])('lets %s jump to edit the information for the shareholders', async (_, currentUser) => {
    renderPrivateHome(currentUser)

    const editLink = await screen.findByRole('link', { name: `Editar «${shareholderInfo.title}»` })
    expect(editLink.getAttribute('href')).toBe(EDIT_SHAREHOLDER_INFO_PATH)
  })

  it('does not offer a shareholder to edit the information for the shareholders', async () => {
    renderPrivateHome()

    await screen.findByRole('heading', { name: shareholderInfo.title })
    expect(screen.queryByRole('link', { name: /^Editar/ })).toBeNull()
  })

  it('hides the information for the shareholders when the text does not exist', async () => {
    fetchShareholderInfo.mockResolvedValue(null)
    renderPrivateHome()

    await screen.findByRole('heading', { name: currentMeeting.title })
    expect(screen.queryByRole('heading', { name: shareholderInfo.title })).toBeNull()
  })

  it('offers quick links to the current meeting, the form, the history and the shareholders', async () => {
    renderPrivateHome()

    await screen.findByRole('heading', { name: currentMeeting.title })
    expect(getLinkPath(/Junta actual/)).toBe(MEETINGS_PATH)
    expect(getLinkPath(/Boletín de representación/)).toBe(MEETINGS_PATH)
    expect(getLinkPath(/Histórico de juntas/)).toBe('/meetings/history')
    expect(getLinkPath(/Accionariado/)).toBe('/shareholders')
    expect(screen.queryByRole('link', { name: /Consejo/ })).toBeNull()
    expect(screen.queryByRole('link', { name: /Auditoría/ })).toBeNull()
  })
})
