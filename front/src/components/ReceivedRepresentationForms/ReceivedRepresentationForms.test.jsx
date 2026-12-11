import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import MeetingDetail from '../../pages/meetings/MeetingDetail'
import { fetchMeeting } from '../../services/meetingService'
import { fetchReceivedRepresentationForms } from '../../services/representationFormService'
import ReceivedRepresentationForms from './ReceivedRepresentationForms'

vi.mock('../../services/representationFormService', () => ({
  fetchMyRepresentationForm: vi.fn(() => new Promise(() => {})),
  fetchReceivedRepresentationForms: vi.fn(),
}))
vi.mock('../../services/meetingService', () => ({ fetchMeeting: vi.fn() }))

const MEETING_ID = 7
const SECTION_TITLE = 'Boletines recibidos'
const WAIT_OPTIONS = { timeout: 3000 }
const MAILBOX_NOTICE =
  'La app no guarda copia de los boletines. Los PDF se consultan en el buzón de correo de la sociedad.'

const receivedForms = [
  {
    id: 2,
    shareholder_name: 'Ana Pérez',
    sent_to: 'juntas@example.com',
    sent_at: '2026-12-03T10:00:00Z',
    status: 'sent',
  },
  {
    id: 1,
    shareholder_name: 'Inversiones Levante S.L.',
    sent_to: 'juntas@example.com',
    sent_at: '2026-12-02T15:30:00Z',
    status: 'failed',
  },
]

const meeting = {
  id: MEETING_ID,
  title: 'Junta General Ordinaria 2027',
  phase: 'current',
  announcement: 'Anuncio de prueba',
  legal_terms: 'Marco legal de prueba',
  calls: [],
  documents: [],
}

const withTheme = (element) => <ThemeProvider theme={theme}>{element}</ThemeProvider>

const renderSection = () => render(withTheme(<ReceivedRepresentationForms meetingId={MEETING_ID} />))

const renderMeetingDetail = (currentUser) =>
  render(
    withTheme(
      <MemoryRouter initialEntries={[`/meetings/${MEETING_ID}`]}>
        <Routes>
          <Route path="/meetings/:meetingId" element={<MeetingDetail currentUser={currentUser} />} />
        </Routes>
      </MemoryRouter>,
    ),
  )

describe('ReceivedRepresentationForms', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows a loading indicator while the forms are being fetched', () => {
    fetchReceivedRepresentationForms.mockReturnValue(new Promise(() => {}))
    renderSection()

    expect(screen.getByRole('progressbar', { name: 'Cargando los boletines recibidos' })).toBeTruthy()
  })

  it('lists each received form with its shareholder, date and status', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue(receivedForms)
    renderSection()

    await screen.findByText('Ana Pérez', {}, WAIT_OPTIONS)
    const table = screen.getByRole('table', { name: SECTION_TITLE })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))).toEqual([
      ['Ana Pérez', '03/12/2026 a las 11:00 h', 'Enviado'],
      ['Inversiones Levante S.L.', '02/12/2026 a las 16:30 h', 'Error en el envío'],
    ])
    expect(fetchReceivedRepresentationForms).toHaveBeenCalledWith(MEETING_ID)
  })

  it('tells that the PDF files are only in the company mailbox', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue(receivedForms)
    renderSection()

    expect(await screen.findByText(MAILBOX_NOTICE, {}, WAIT_OPTIONS)).toBeTruthy()
  })

  it('shows a message when no form has been received', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue([])
    renderSection()

    expect(await screen.findByText('Todavía no se ha recibido ningún boletín para esta junta.', {}, WAIT_OPTIONS)).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('shows the error message when the forms cannot be loaded', async () => {
    const errorMessage = 'Junta no encontrada'
    fetchReceivedRepresentationForms.mockRejectedValue(new Error(errorMessage))
    renderSection()

    expect(await screen.findByText(errorMessage, {}, WAIT_OPTIONS)).toBeTruthy()
  })
})

describe('Received representation forms in the meeting detail', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it.each([
    ['a manager', { role: 'manager' }],
    ['an admin', { role: 'admin' }],
  ])('are shown to %s', async (_, currentUser) => {
    fetchMeeting.mockResolvedValue(meeting)
    fetchReceivedRepresentationForms.mockResolvedValue(receivedForms)
    renderMeetingDetail(currentUser)

    expect(await screen.findByText(SECTION_TITLE, {}, WAIT_OPTIONS)).toBeTruthy()
    await waitFor(() => expect(fetchReceivedRepresentationForms).toHaveBeenCalledWith(MEETING_ID))
  })

  it('are not shown to a shareholder', async () => {
    fetchMeeting.mockResolvedValue(meeting)
    renderMeetingDetail({ role: 'user', shareholder: { id: 3 } })

    expect(await screen.findByText(meeting.title, {}, WAIT_OPTIONS)).toBeTruthy()
    expect(screen.queryByText(SECTION_TITLE)).toBeNull()
    expect(fetchReceivedRepresentationForms).not.toHaveBeenCalled()
  })
})
