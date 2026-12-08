import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MeetingDetail from './MeetingDetail'
import { fetchMeeting } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeeting: vi.fn() }))
vi.mock('../../components/BackButton/BackButton', () => ({
  default: ({ label }) => <button>{label}</button>,
}))
vi.mock('../../components/EmptyState/EmptyState', () => ({
  default: ({ title }) => <div>{title}</div>,
}))
vi.mock('../../components/MeetingDetails/MeetingDetails', () => ({
  default: ({ meeting, onDocumentDeleted }) => (
    <div>
      <h2>{meeting.title}</h2>
      <ul>
        {meeting.documents.map((document) => (
          <li key={document.id}>
            {document.name}
            {onDocumentDeleted && (
              <button onClick={() => onDocumentDeleted(document.id)}>{`Borrar ${document.name}`}</button>
            )}
          </li>
        ))}
      </ul>
    </div>
  ),
}))

const MEETING_WITH_DOCUMENTS = {
  id: 7,
  title: 'Junta ordinaria 2025',
  documents: [
    { id: 1, name: 'Acta.pdf' },
    { id: 2, name: 'Anexo añadido después.pdf' },
  ],
}

const renderPage = (role = 'user') =>
  render(
    <MemoryRouter initialEntries={['/meetings/7']}>
      <Routes>
        <Route path="/meetings/:meetingId" element={<MeetingDetail currentUser={{ id: 1, role }} />} />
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

  it('shows the meeting and all its documents, including later additions', async () => {
    fetchMeeting.mockResolvedValue(MEETING_WITH_DOCUMENTS)
    renderPage()
    expect(await screen.findByText('Junta ordinaria 2025')).toBeTruthy()
    expect(screen.getByText('Acta.pdf')).toBeTruthy()
    expect(screen.getByText('Anexo añadido después.pdf')).toBeTruthy()
    expect(fetchMeeting).toHaveBeenCalledWith('7')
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

  it.each(['manager', 'admin'])('lets a %s delete documents and removes them from the list', async (role) => {
    fetchMeeting.mockResolvedValue(MEETING_WITH_DOCUMENTS)
    renderPage(role)

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Acta.pdf' }))

    expect(screen.queryByText('Acta.pdf')).toBeNull()
    expect(screen.getByText('Anexo añadido después.pdf')).toBeTruthy()
  })

  it('does not let a user delete documents', async () => {
    fetchMeeting.mockResolvedValue(MEETING_WITH_DOCUMENTS)
    renderPage('user')

    expect(await screen.findByText('Acta.pdf')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Borrar/ })).toBeNull()
  })
})
