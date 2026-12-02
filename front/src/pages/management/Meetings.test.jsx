import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  afterEach(cleanup)

  it('lists all meetings with their phase and links to the detail', async () => {
    fetchMeetings.mockResolvedValue([
      { id: 1, title: 'Junta borrador', phase: 'draft', last_call_at: null },
      { id: 2, title: 'Junta pasada', phase: 'historic', last_call_at: '2026-06-10T10:00:00Z' },
    ])
    renderPage()
    const draftLink = await screen.findByRole('link', { name: 'Junta borrador' })
    expect(draftLink.getAttribute('href')).toBe('/meetings/1')
    expect(screen.getByRole('link', { name: 'Junta pasada' }).getAttribute('href')).toBe('/meetings/2')
    expect(screen.getByText('Histórica')).toBeTruthy()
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
    expect(within(rows[0]).getByText('Junta 2025')).toBeTruthy()
    expect(within(rows[1]).getByText('Junta 2024')).toBeTruthy()
  })

  it('filters by phase when the user changes the selector', async () => {
    fetchMeetings.mockResolvedValue([])
    renderPage()
    const selector = await screen.findByRole('combobox', { name: 'Filtrar por fase' })

    fireEvent.mouseDown(selector)
    fireEvent.click(within(screen.getByRole('listbox')).getByText('Borrador'))

    expect(fetchMeetings).toHaveBeenLastCalledWith('draft')
  })

  it('shows the error message when the request fails', async () => {
    fetchMeetings.mockRejectedValue(new Error('No se ha podido cargar el listado de juntas.'))
    renderPage()
    expect(await screen.findByText('No se ha podido cargar el listado de juntas.')).toBeTruthy()
  })

  it('clears the previous error when the phase changes', async () => {
    fetchMeetings
      .mockRejectedValueOnce(new Error('No se ha podido cargar el listado de juntas.'))
      .mockResolvedValueOnce([{ id: 4, title: 'Junta vigente', phase: 'current', last_call_at: null }])
    renderPage()
    await screen.findByText('No se ha podido cargar el listado de juntas.')

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Filtrar por fase' }))
    fireEvent.click(within(screen.getByRole('listbox')).getByText('Vigente'))

    expect(await screen.findByRole('link', { name: 'Junta vigente' })).toBeTruthy()
    expect(screen.queryByText('No se ha podido cargar el listado de juntas.')).toBeNull()
  })
})
