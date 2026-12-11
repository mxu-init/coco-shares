import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MeetingsHistory from './MeetingsHistory'
import { fetchMeetings } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeetings: vi.fn() }))
vi.mock('../../components/MeetingSummaryCard/MeetingSummaryCard', () => ({
  default: ({ meeting, canManageDocuments, onDocumentUploaded, onDocumentDeleted }) => (
    <article aria-label={meeting.title}>
      <ul>
        {meeting.documents.map((document) => (
          <li key={document.id}>{document.title}</li>
        ))}
      </ul>
      {canManageDocuments && (
        <>
          <button onClick={() => onDocumentUploaded(meeting.id, UPLOADED_DOCUMENT)}>Simular subida</button>
          <button onClick={() => onDocumentDeleted(meeting.id, meeting.documents[0].id)}>Simular borrado</button>
        </>
      )}
    </article>
  ),
}))

const UPLOADED_DOCUMENT = { id: 9, title: 'Acta de la junta' }

const HISTORIC_MEETINGS = [
  { id: 3, title: 'Junta mayo 2026', last_call_at: '2026-05-19T08:00:00Z', documents: [{ id: 1, title: 'Convocatoria' }] },
  { id: 2, title: 'Junta marzo 2026', last_call_at: '2026-03-11T09:00:00Z', documents: [] },
  { id: 1, title: 'Junta junio 2025', last_call_at: '2025-06-27T08:00:00Z', documents: [] },
]

const getArticleTitles = (container) =>
  within(container).getAllByRole('article').map((article) => article.getAttribute('aria-label'))

describe('MeetingsHistory', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('shows the loader while the meetings are loading', () => {
    fetchMeetings.mockReturnValue(new Promise(() => {}))
    render(<MeetingsHistory />)
    expect(screen.getByLabelText('Cargando el histórico de juntas')).toBeTruthy()
  })

  it('requests only historic meetings and groups them by year keeping the order received', async () => {
    fetchMeetings.mockResolvedValue(HISTORIC_MEETINGS)
    render(<MeetingsHistory />)

    const year2026 = (await screen.findByRole('heading', { name: 'Año 2026' })).closest('section')
    const year2025 = screen.getByRole('heading', { name: 'Año 2025' }).closest('section')
    expect(getArticleTitles(year2026)).toEqual(['Junta mayo 2026', 'Junta marzo 2026'])
    expect(getArticleTitles(year2025)).toEqual(['Junta junio 2025'])
    expect(fetchMeetings).toHaveBeenCalledWith('historic')
  })

  it('does not let a shareholder manage the documents', async () => {
    fetchMeetings.mockResolvedValue(HISTORIC_MEETINGS)
    render(<MeetingsHistory currentUser={{ role: 'user' }} />)

    await screen.findByRole('heading', { name: 'Año 2026' })
    expect(screen.queryByRole('button', { name: 'Simular subida' })).toBeNull()
  })

  it('adds an uploaded document and removes a deleted one in its meeting', async () => {
    fetchMeetings.mockResolvedValue(HISTORIC_MEETINGS)
    render(<MeetingsHistory currentUser={{ role: 'manager' }} />)
    const mayMeeting = await screen.findByRole('article', { name: 'Junta mayo 2026' })

    fireEvent.click(within(mayMeeting).getByRole('button', { name: 'Simular borrado' }))
    fireEvent.click(within(mayMeeting).getByRole('button', { name: 'Simular subida' }))

    expect(within(mayMeeting).queryByText('Convocatoria')).toBeNull()
    expect(within(mayMeeting).getByText('Acta de la junta')).toBeTruthy()
    expect(within(screen.getByRole('article', { name: 'Junta marzo 2026' })).queryByText('Acta de la junta')).toBeNull()
  })

  it('shows a message when there are no past meetings', async () => {
    fetchMeetings.mockResolvedValue([])
    render(<MeetingsHistory />)
    expect(await screen.findByText('Todavía no hay juntas anteriores.')).toBeTruthy()
  })

  it('shows the error message when the request fails', async () => {
    fetchMeetings.mockRejectedValue(new Error('No se ha podido cargar el listado de juntas.'))
    render(<MeetingsHistory />)
    expect(await screen.findByText('No se ha podido cargar el listado de juntas.')).toBeTruthy()
  })
})
