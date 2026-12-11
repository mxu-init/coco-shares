import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EditMeeting from './EditMeeting'
import { fetchMeeting, updateMeeting, updateMeetingStatus } from '../../services/meetingService'

vi.mock('../../services/representationFormService', () => ({
  fetchReceivedRepresentationForms: vi.fn().mockResolvedValue([]),
}))
vi.mock('../../services/meetingService', () => ({
  fetchMeeting: vi.fn(),
  updateMeeting: vi.fn(),
  updateMeetingStatus: vi.fn(),
}))
vi.mock('../../hooks/useMeetingDefaultTexts', () => ({
  useMeetingDefaultTexts: () => ({ defaultTexts: { announcement: '' }, isLoading: false, hasError: false }),
}))
vi.mock('../../components/MeetingDocumentsStep/MeetingDocumentsStep', () => ({
  default: ({ documents, onBack, children }) => (
    <section>
      <h3>Documentos</h3>
      <p>{documents.map((document) => document.title).join(', ')}</p>
      <button onClick={onBack}>Anterior</button>
      {children}
    </section>
  ),
}))
vi.mock('../../components/MeetingNoticeEmailStep/MeetingNoticeEmailStep', () => ({
  default: ({ noticeEmail, onNext }) => (
    <section>
      <h3>Correo de convocatoria</h3>
      <p>{`Asunto del correo: ${noticeEmail.subject}`}</p>
      <button onClick={onNext}>Ir a revisar</button>
    </section>
  ),
}))
vi.mock('../../components/MeetingReviewStep/MeetingReviewStep', () => ({
  default: ({ meeting, onFinish, onPublished }) => (
    <section>
      <h3>Revisar y publicar</h3>
      <p>{`Revisión con ${meeting.documents.length} documentos`}</p>
      <button onClick={() => onFinish(meeting)}>Finalizar</button>
      <button onClick={() => onPublished({ ...meeting, status: 'published' })}>Publicar junta</button>
    </section>
  ),
}))
vi.mock('../../components/BackButton/BackButton', () => ({
  default: ({ label }) => <button>{label}</button>,
}))

const CURRENT_MEETING = {
  id: 7,
  type: 'ordinary',
  title: 'Junta General Ordinaria',
  announcement: 'Anuncio de la junta',
  legal_terms: 'Marco legal de la junta',
  phase: 'current',
  documents: [{ id: 1, title: 'Orden del día', uploaded_at: '2026-12-01T10:00:00Z' }],
  calls: [
    { call_number: 1, starts_at: '2020-06-15T08:00:00Z', location: 'Madrid', online_url: null },
    { call_number: 2, starts_at: '2099-06-15T08:00:00Z', location: 'Madrid', online_url: null },
  ],
}

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/management/meetings/7/edit']}>
      <Routes>
        <Route path="/management/meetings/:meetingId/edit" element={<EditMeeting />} />
        <Route path="/management/meetings" element={<h1>Gestión de juntas</h1>} />
      </Routes>
    </MemoryRouter>,
  )

describe('EditMeeting', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('loads the meeting into the form', async () => {
    fetchMeeting.mockResolvedValue(CURRENT_MEETING)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }))

    expect(fetchMeeting).toHaveBeenCalledWith('7')
    expect(screen.getByLabelText('Título de la junta').value).toBe('Junta General Ordinaria')
    expect(screen.getByLabelText('Información de la junta').value).toBe('Anuncio de la junta')
    expect(screen.getByLabelText('Marco legal').value).toBe('Marco legal de la junta')
  })

  it('saves the changes of the current meeting even if its first call has passed and moves to its documents', async () => {
    fetchMeeting.mockResolvedValue(CURRENT_MEETING)
    updateMeeting.mockResolvedValue({ ...CURRENT_MEETING, title: 'Junta corregida' })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }))
    fireEvent.change(screen.getByLabelText('Título de la junta'), { target: { value: 'Junta corregida' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar y continuar' }))

    expect(await screen.findByText('Orden del día')).toBeTruthy()
    expect(updateMeeting).toHaveBeenCalledWith('7', {
      type: 'ordinary',
      title: 'Junta corregida',
      announcement: 'Anuncio de la junta',
      legal_terms: 'Marco legal de la junta',
    })
    await waitFor(() => expect(fetchMeeting).toHaveBeenCalledTimes(2))
  })

  it('goes back from the documents step to the form', async () => {
    fetchMeeting.mockResolvedValue(CURRENT_MEETING)
    updateMeeting.mockResolvedValue(CURRENT_MEETING)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar y continuar' }))
    await screen.findByText('Orden del día')
    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))

    expect(screen.getByLabelText('Título de la junta').value).toBe('Junta General Ordinaria')
  })

  const goToReview = async () => {
    fetchMeeting.mockResolvedValue(CURRENT_MEETING)
    updateMeeting.mockResolvedValue(CURRENT_MEETING)
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar y continuar' }))
    await screen.findByText('Orden del día')
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Asunto del correo: Convocatoria: Junta General Ordinaria')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ir a revisar' }))
  }

  it('reviews the meeting with its documents and goes back to the list with the saved message', async () => {
    await goToReview()

    expect(screen.getByText('Revisión con 1 documentos')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar' }))

    expect(await screen.findByRole('heading', { name: 'Gestión de juntas' })).toBeTruthy()
  })

  it('goes back to the list after publishing from the review step', async () => {
    await goToReview()

    fireEvent.click(screen.getByRole('button', { name: 'Publicar junta' }))

    expect(await screen.findByRole('heading', { name: 'Gestión de juntas' })).toBeTruthy()
  })

  it('shows the error message when the changes cannot be saved', async () => {
    fetchMeeting.mockResolvedValue(CURRENT_MEETING)
    updateMeeting.mockRejectedValue(new Error('No se puede cambiar el tipo de una junta vigente'))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar y continuar' }))

    expect(await screen.findByText('No se puede cambiar el tipo de una junta vigente')).toBeTruthy()
  })

  it('unpublishes the current meeting and reloads it', async () => {
    fetchMeeting.mockResolvedValueOnce(CURRENT_MEETING).mockResolvedValueOnce({ ...CURRENT_MEETING, phase: 'draft' })
    updateMeetingStatus.mockResolvedValue({ ...CURRENT_MEETING, status: 'draft' })
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Despublicar' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Despublicar' }))

    expect(await screen.findByText('La junta se ha despublicado')).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Publicar' })).toBeTruthy()
    expect(updateMeetingStatus).toHaveBeenCalledWith(7, 'draft', null)
  })

  it('does not show the form for a historic meeting', async () => {
    fetchMeeting.mockResolvedValue({ ...CURRENT_MEETING, phase: 'historic' })
    renderPage()

    expect(await screen.findByText(/Las juntas históricas no se pueden editar/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull()
  })

  it('shows a message when the meeting does not exist', async () => {
    fetchMeeting.mockResolvedValue(null)
    renderPage()

    expect(await screen.findByText('La junta que busca no existe o ya no está disponible.')).toBeTruthy()
  })

  it('does not allow changing the status while there are unsaved changes', async () => {
    fetchMeeting.mockResolvedValue(CURRENT_MEETING)
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Siguiente' }))
    fireEvent.change(screen.getByLabelText('Título de la junta'), { target: { value: 'Junta corregida' } })

    expect(screen.getByRole('button', { name: 'Despublicar' }).disabled).toBe(true)
    expect(screen.getByText('Guarde los cambios antes de publicar o despublicar la junta.')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Título de la junta'), { target: { value: 'Junta General Ordinaria' } })

    expect(screen.getByRole('button', { name: 'Despublicar' }).disabled).toBe(false)
  })
})
