import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ManagementMeetings from './Meetings'
import { fetchMeetings } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeetings: vi.fn() }))

const renderPage = () =>
  render(
    <MemoryRouter>
      <ManagementMeetings />
    </MemoryRouter>,
  )

describe('ManagementMeetings', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lists all meetings with their phase and links to the detail', async () => {
    fetchMeetings.mockResolvedValue([
      { id: 1, title: 'Junta borrador', phase: 'draft', last_call_at: null },
      { id: 2, title: 'Junta pasada', phase: 'historic', last_call_at: '2026-06-10T10:00:00Z' },
    ])
    renderPage()
    expect(await screen.findByRole('link', { name: 'Junta borrador' })).toHaveAttribute('href', '/meetings/1')
    expect(screen.getByRole('link', { name: 'Junta pasada' })).toHaveAttribute('href', '/meetings/2')
    expect(screen.getByText('Histórica')).toBeInTheDocument()
    expect(fetchMeetings).toHaveBeenCalledWith(undefined)
  })

  it('keeps the order received from the API', async () => {
    fetchMeetings.mockResolvedValue([
      { id: 3, title: 'Junta 2025', phase: 'historic', last_call_at: null },
      { id: 2, title: 'Junta 2024', phase: 'historic', last_call_at: null },
    ])
    renderPage()
    await screen.findByText('Junta 2025')
    const rows = screen.getAllByRole('row').slice(1)
    expect(within(rows[0]).getByText('Junta 2025')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Junta 2024')).toBeInTheDocument()
  })

  it('filters by phase when the user changes the selector', async () => {
    fetchMeetings.mockResolvedValue([])
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('combobox')

    await user.click(screen.getByRole('combobox'))
    await user.click(within(screen.getByRole('listbox')).getByText('Borrador'))

    expect(fetchMeetings).toHaveBeenLastCalledWith('draft')
  })

  it('shows the error message when the request fails', async () => {
    fetchMeetings.mockRejectedValue(new Error('No se ha podido cargar el listado de juntas.'))
    renderPage()
    expect(await screen.findByText('No se ha podido cargar el listado de juntas.')).toBeInTheDocument()
  })
})