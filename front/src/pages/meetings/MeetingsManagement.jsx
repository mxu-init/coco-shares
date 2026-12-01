import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MeetingsManagement from './MeetingsManagement'
import { fetchMeetings } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeetings: vi.fn() }))
vi.mock('../../components/MeetingSummaryCard/MeetingSummaryCard', () => ({
  default: ({ meeting }) => <article>{meeting.title}</article>,
}))

describe('MeetingsManagement', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists all meetings, drafts included, without phase filter at first', async () => {
    fetchMeetings.mockResolvedValue([
      { id: 1, title: 'Borrador de junta' },
      { id: 2, title: 'Junta vigente' },
    ])
    render(<MeetingsManagement />)
    expect(await screen.findByText('Borrador de junta')).toBeInTheDocument()
    expect(screen.getByText('Junta vigente')).toBeInTheDocument()
    expect(fetchMeetings).toHaveBeenCalledWith(undefined)
  })

  it('keeps the order received from the API', async () => {
    fetchMeetings.mockResolvedValue([
      { id: 3, title: 'Junta 2025' },
      { id: 2, title: 'Junta 2024' },
      { id: 1, title: 'Junta 2023' },
    ])
    render(<MeetingsManagement />)
    const items = await screen.findAllByRole('article')
    expect(items.map((item) => item.textContent)).toEqual(['Junta 2025', 'Junta 2024', 'Junta 2023'])
  })

  it('filters by phase when the user changes the selector', async () => {
    fetchMeetings.mockResolvedValue([])
    const user = userEvent.setup()
    render(<MeetingsManagement />)
    await screen.findByText('No hay juntas en esta fase.')

    await user.click(screen.getByRole('combobox', { name: /fase/i }))
    await user.click(within(screen.getByRole('listbox')).getByText('Borradores'))

    expect(fetchMeetings).toHaveBeenLastCalledWith('draft')
  })

  it('shows the error message when the request fails', async () => {
    fetchMeetings.mockRejectedValue(new Error('Error al cargar las juntas'))
    render(<MeetingsManagement />)
    expect(await screen.findByText('Error al cargar las juntas')).toBeInTheDocument()
  })
})