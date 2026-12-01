import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MeetingsHistory from './MeetingsHistory'
import { fetchMeetings } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeetings: vi.fn() }))
vi.mock('../../components/MeetingSummaryCard/MeetingSummaryCard', () => ({
  default: ({ meeting }) => <article>{meeting.title}</article>,
}))

describe('MeetingsHistory', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('shows the loader while the meetings are loading', () => {
    fetchMeetings.mockReturnValue(new Promise(() => {}))
    render(<MeetingsHistory />)
    expect(screen.getByLabelText('Cargando el histórico de juntas')).toBeTruthy()
  })

  it('requests only historic meetings and keeps the order received', async () => {
    fetchMeetings.mockResolvedValue([
      { id: 3, title: 'Junta 2025' },
      { id: 2, title: 'Junta 2024' },
      { id: 1, title: 'Junta 2023' },
    ])
    render(<MeetingsHistory />)
    const items = await screen.findAllByRole('article')
    expect(items.map((item) => item.textContent)).toEqual(['Junta 2025', 'Junta 2024', 'Junta 2023'])
    expect(fetchMeetings).toHaveBeenCalledWith('historic')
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