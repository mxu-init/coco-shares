import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MeetingDetail from './MeetingDetail'
import { MEETING_BACK_LINKS, buildMeetingLinkState } from './meetingConfig'
import { fetchMeeting } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeeting: vi.fn() }))
vi.mock('../../components/BackButton/BackButton', () => ({
  default: ({ to, label }) => <a href={to}>{label}</a>,
}))
vi.mock('../../components/EmptyState/EmptyState', () => ({
  default: ({ title }) => <div>{title}</div>,
}))
vi.mock('../../components/MeetingOverview/MeetingOverview', () => ({
  default: ({ meeting, phase, onDocumentUploaded, onDocumentDeleted }) => (
    <div>
      <p>{`Fase: ${phase}`}</p>
      <ul>
        {meeting.documents.map((document) => (
          <li key={document.id}>
            {document.title}
            <button onClick={() => onDocumentDeleted(document.id)}>{`Borrar ${document.title}`}</button>
          </li>
        ))}
      </ul>
      <button onClick={() => onDocumentUploaded(UPLOADED_DOCUMENT)}>Simular subida</button>
    </div>
  ),
}))

const UPLOADED_DOCUMENT = { id: 3, title: 'Acta de la junta' }

const HISTORIC_MEETING = {
  id: 7,
  type: 'ordinary',
  phase: 'historic',
  title: 'Junta ordinaria 2025',
  documents: [
    { id: 1, title: 'Orden del día' },
    { id: 2, title: 'Anexo añadido después' },
  ],
}

const renderPage = (locationState) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/meetings/7', state: locationState }]}>
      <Routes>
        <Route path="/meetings/:meetingId" element={<MeetingDetail currentUser={{ id: 1, role: 'manager' }} />} />
      </Routes>
    </MemoryRouter>,
  )

describe('MeetingDetail', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('shows the loader while the meeting is loading', () => {
    fetchMeeting.mockReturnValue(new Promise(() => {}))
    renderPage()
    expect(screen.getByLabelText('Cargando la junta')).toBeTruthy()
  })

  it('shows the meeting title, phase and type with the overview for its phase', async () => {
    fetchMeeting.mockResolvedValue(HISTORIC_MEETING)
    renderPage()

    expect(await screen.findByRole('heading', { name: 'Junta ordinaria 2025' })).toBeTruthy()
    expect(screen.getByText('Histórica')).toBeTruthy()
    expect(screen.getByText('Junta ordinaria')).toBeTruthy()
    expect(screen.getByText('Fase: historic')).toBeTruthy()
    expect(fetchMeeting).toHaveBeenCalledWith('7')
  })

  it('adds an uploaded document and removes a deleted one', async () => {
    fetchMeeting.mockResolvedValue(HISTORIC_MEETING)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Simular subida' }))
    fireEvent.click(screen.getByRole('button', { name: 'Borrar Orden del día' }))

    expect(screen.getByText('Acta de la junta')).toBeTruthy()
    expect(screen.queryByText('Orden del día')).toBeNull()
    expect(screen.getByText('Anexo añadido después')).toBeTruthy()
  })

  it('goes back to the history when it is opened without an origin', async () => {
    fetchMeeting.mockResolvedValue(HISTORIC_MEETING)
    renderPage()

    const backLink = await screen.findByRole('link', { name: 'Volver al histórico' })
    expect(backLink.getAttribute('href')).toBe('/meetings/history')
  })

  it('goes back to the management list when it is opened from there', async () => {
    fetchMeeting.mockResolvedValue(HISTORIC_MEETING)
    renderPage(buildMeetingLinkState(MEETING_BACK_LINKS.MANAGEMENT))

    const backLink = await screen.findByRole('link', { name: 'Volver a gestión de juntas' })
    expect(backLink.getAttribute('href')).toBe(MEETING_BACK_LINKS.MANAGEMENT.path)
  })

  it('shows the not found state when the meeting does not exist', async () => {
    fetchMeeting.mockResolvedValue(null)
    renderPage()
    expect(await screen.findByText('Junta no encontrada')).toBeTruthy()
  })

  it('shows the error message when the request fails', async () => {
    fetchMeeting.mockRejectedValue(new Error('No se pudo cargar la junta'))
    renderPage()
    expect(await screen.findByText('No se pudo cargar la junta')).toBeTruthy()
  })
})
