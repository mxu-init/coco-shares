import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ManagementMeetings from './Meetings'
import { deleteMeeting, fetchMeeting, fetchMeetings, fetchNoticeRecipientsCount, updateMeetingStatus } from '../../services/meetingService'

vi.mock('../../services/representationFormService', () => ({
  fetchReceivedRepresentationForms: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../services/meetingService', () => ({
  fetchMeetings: vi.fn(),
  deleteMeeting: vi.fn(),
  updateMeetingStatus: vi.fn(),
  fetchMeeting: vi.fn(),
  fetchNoticeRecipientsCount: vi.fn(),
}))

const MEETINGS_IN_EVERY_PHASE = [
  { id: 1, title: 'Junta borrador', phase: 'draft', last_call_at: null },
  { id: 2, title: 'Junta vigente', phase: 'current', last_call_at: null },
  { id: 3, title: 'Junta histórica', phase: 'historic', last_call_at: null },
]

const stubSmallScreen = () =>
  vi.stubGlobal('matchMedia', (query) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

const renderPage = (initialEntries = undefined) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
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
    const selector = await screen.findByRole('combobox', { name: 'Fase' })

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

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Fase' }))
    fireEvent.click(within(screen.getByRole('listbox')).getByText('Vigente'))

    expect(await screen.findByRole('link', { name: 'Junta vigente' })).toBeTruthy()
    expect(screen.queryByText('No se ha podido cargar el listado de juntas.')).toBeNull()
  })

  it('shows a message when there are no meetings', async () => {
    fetchMeetings.mockResolvedValue([])
    renderPage()

    expect(await screen.findByText('No se han encontrado juntas.')).toBeTruthy()
  })

  it('links to the form to create a new meeting', async () => {
    fetchMeetings.mockResolvedValue([])
    renderPage()

    const newMeetingLink = await screen.findByRole('link', { name: 'Nueva junta' })
    expect(newMeetingLink.getAttribute('href')).toBe('/management/meetings/new')
  })

  it('offers editing for drafts and the current meeting, and deleting only for drafts', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    renderPage()

    const editDraftLink = await screen.findByRole('link', { name: 'Editar Junta borrador' })
    expect(editDraftLink.getAttribute('href')).toBe('/management/meetings/1/edit')
    expect(screen.getByRole('link', { name: 'Editar Junta vigente' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Borrar Junta borrador' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Borrar Junta vigente' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Editar Junta histórica' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Borrar Junta histórica' })).toBeNull()
  })

  it('offers publishing for drafts and unpublishing for the current meeting', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    renderPage()

    expect(await screen.findByRole('button', { name: 'Publicar Junta borrador' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Despublicar Junta vigente' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Junta histórica/ })).toBeNull()
  })

  it('unpublishes the current meeting and reloads the list', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    updateMeetingStatus.mockResolvedValue({ id: 2, title: 'Junta vigente', status: 'draft' })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Despublicar Junta vigente' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Despublicar' }))

    expect(await screen.findByText('La junta se ha despublicado')).toBeTruthy()
    expect(updateMeetingStatus).toHaveBeenCalledWith(2, 'draft', null)
    await waitFor(() => expect(fetchMeetings).toHaveBeenCalledTimes(2))
  })

  it('shows the error message when the status cannot be changed', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    updateMeetingStatus.mockRejectedValue(new Error('Ya hay otra junta vigente publicada'))
    fetchMeeting.mockResolvedValue({ ...MEETINGS_IN_EVERY_PHASE[0], announcement: 'Anuncio' })
    fetchNoticeRecipientsCount.mockResolvedValue(2)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Publicar Junta borrador' }))
    const dialog = screen.getByRole('dialog')
    await within(dialog).findByLabelText('Asunto')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }))

    expect(await screen.findByText('Ya hay otra junta vigente publicada')).toBeTruthy()
  })

  it('asks for confirmation and removes the meeting after deleting it', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    deleteMeeting.mockResolvedValue()
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Junta borrador' }))
    const dialog = screen.getByRole('dialog', { name: '¿Borrar la junta «Junta borrador»?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Borrar' }))

    expect(await screen.findByText('La junta se ha borrado')).toBeTruthy()
    expect(deleteMeeting).toHaveBeenCalledWith(1)
    expect(screen.queryByRole('link', { name: 'Junta borrador' })).toBeNull()
  })

  it('hides the deletion message when the phase filter changes', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    deleteMeeting.mockResolvedValue()
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Junta borrador' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }))
    expect(await screen.findByText('La junta se ha borrado')).toBeTruthy()

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Fase' }))
    fireEvent.click(screen.getByRole('option', { name: 'Borrador' }))

    expect(screen.queryByText('La junta se ha borrado')).toBeNull()
  })

  it('does not delete the meeting when the user cancels', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Junta borrador' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(deleteMeeting).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Junta borrador' })).toBeTruthy()
  })

  it('shows the error message when the meeting cannot be deleted', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    deleteMeeting.mockRejectedValue(new Error('Solo se pueden borrar juntas en borrador'))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Borrar Junta borrador' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }))

    expect(await screen.findByText('Solo se pueden borrar juntas en borrador')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Junta borrador' })).toBeTruthy()
  })

  it('shows the message received after saving a meeting', async () => {
    fetchMeetings.mockResolvedValue([])
    renderPage([{ pathname: '/management/meetings', state: { feedback: { severity: 'success', message: 'Los cambios de la junta se han guardado' } } }])

    expect(await screen.findByText('Los cambios de la junta se han guardado')).toBeTruthy()
  })

  it('warns about the notice emails that could not be sent after publishing', async () => {
    fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
    fetchMeeting.mockResolvedValue({ ...MEETINGS_IN_EVERY_PHASE[0], announcement: 'Anuncio' })
    fetchNoticeRecipientsCount.mockResolvedValue(2)
    updateMeetingStatus.mockResolvedValue({
      id: 1,
      title: 'Junta borrador',
      status: 'published',
      notice_delivery: { recipient_count: 2, failed_recipients: ['ana@example.com'] },
    })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Publicar Junta borrador' }))
    const dialog = screen.getByRole('dialog')
    await within(dialog).findByLabelText('Asunto')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }))

    expect(
      await screen.findByText(
        'La junta se ha publicado, pero el correo de convocatoria no se ha podido enviar a 1 de 2 accionistas: ana@example.com.',
      ),
    ).toBeTruthy()
  })

  describe('on small screens', () => {
    beforeEach(stubSmallScreen)
    afterEach(() => vi.unstubAllGlobals())

    it('lists each meeting as a row with its phase and only the actions its phase allows', async () => {
      fetchMeetings.mockResolvedValue(MEETINGS_IN_EVERY_PHASE)
      renderPage()

      const [draftRow, currentRow, historicRow] = await screen.findAllByRole('listitem')
      expect(screen.queryByRole('table')).toBeNull()
      expect(within(draftRow).getByRole('link', { name: 'Junta borrador' }).getAttribute('href')).toBe('/meetings/1')
      expect(within(draftRow).getByText('Borrador')).toBeTruthy()
      expect(within(draftRow).getByRole('link', { name: 'Editar Junta borrador' })).toBeTruthy()
      expect(within(draftRow).getByRole('button', { name: 'Borrar Junta borrador' })).toBeTruthy()
      expect(within(currentRow).getByRole('link', { name: 'Editar Junta vigente' })).toBeTruthy()
      expect(within(currentRow).queryByRole('button', { name: 'Borrar Junta vigente' })).toBeNull()
      expect(within(historicRow).queryByRole('link', { name: 'Editar Junta histórica' })).toBeNull()
    })

    it('shows a message when there are no meetings', async () => {
      fetchMeetings.mockResolvedValue([])
      renderPage()

      expect(await screen.findByText('No se han encontrado juntas.')).toBeTruthy()
    })
  })
})
