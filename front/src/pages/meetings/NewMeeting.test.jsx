import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NewMeeting from './NewMeeting'
import { createMeeting, updateMeeting, updateMeetingStatus } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({
  createMeeting: vi.fn(),
  updateMeeting: vi.fn(),
  updateMeetingStatus: vi.fn(),
}))
vi.mock('../../hooks/useMeetingDefaultTexts', () => ({
  useMeetingDefaultTexts: () => ({ defaultTexts: { announcement: '' }, isLoading: false, hasError: false }),
}))
vi.mock('../../components/BackButton/BackButton', () => ({
  default: ({ label }) => <button>{label}</button>,
}))
vi.mock('../../components/MeetingForm/MeetingForm', () => ({
  default: ({ steps, initialForm, initialStep = 0, submitLabel = 'Guardar borrador y continuar', onSubmit }) => (
    <div>
      <p>{`Pasos: ${steps.join(', ')}`}</p>
      <p>{`Paso inicial: ${initialStep}`}</p>
      <p>{`Título: ${initialForm.title}`}</p>
      <button onClick={() => onSubmit({ title: 'Junta nueva' })}>{submitLabel}</button>
    </div>
  ),
}))
vi.mock('../../components/MeetingDocumentsStep/MeetingDocumentsStep', () => ({
  default: ({ meetingId, documents, notice, onDocumentsChange, onBack, children }) => (
    <div>
      {notice}
      <p>{`Documentos de la junta ${meetingId}: ${documents.map((document) => document.title).join(', ')}`}</p>
      <button onClick={() => onDocumentsChange([...documents, { id: 1, title: 'Orden del día' }])}>Simular subida</button>
      <button onClick={onBack}>Anterior</button>
      {children}
    </div>
  ),
}))

const DRAFT_MEETING = {
  id: 8,
  type: 'ordinary',
  title: 'Junta nueva',
  announcement: 'Anuncio',
  legal_terms: 'Marco legal',
  status: 'draft',
  calls: [{ call_number: 1, starts_at: '2027-06-22T08:00:00Z', location: 'Madrid', online_url: null }],
}

function ManagementPage() {
  const location = useLocation()
  return <p>{location.state.successMessage}</p>
}

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/management/meetings/new']}>
      <Routes>
        <Route path="/management/meetings/new" element={<NewMeeting />} />
        <Route path="/management/meetings" element={<ManagementPage />} />
      </Routes>
    </MemoryRouter>,
  )

const saveDraft = async () => {
  createMeeting.mockResolvedValue(DRAFT_MEETING)
  renderPage()
  fireEvent.click(screen.getByRole('button', { name: 'Guardar borrador y continuar' }))
  await screen.findByText(/Documentos de la junta 8/)
}

describe('NewMeeting', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('shows the three steps of the wizard', () => {
    renderPage()
    expect(screen.getByText('Pasos: Convocatorias, Datos de la junta, Documentos')).toBeTruthy()
  })

  it('saves the draft and moves to the documents step of the new meeting', async () => {
    await saveDraft()

    expect(createMeeting).toHaveBeenCalledWith({ title: 'Junta nueva' })
    expect(screen.getByText('La junta se ha guardado como borrador')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeTruthy()
  })

  it('goes back to the meetings list with the draft message when finishing', async () => {
    await saveDraft()

    fireEvent.click(screen.getByRole('button', { name: 'Finalizar' }))

    expect(screen.getByText('La junta se ha guardado como borrador')).toBeTruthy()
    expect(screen.queryByText(/Documentos de la junta 8/)).toBeNull()
  })

  it('reports the publication when the meeting is published before finishing', async () => {
    updateMeetingStatus.mockResolvedValue({ ...DRAFT_MEETING, status: 'published' })
    await saveDraft()

    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Publicar' }).at(-1))
    await screen.findByText('La junta se ha publicado')
    fireEvent.click(await screen.findByRole('button', { name: 'Finalizar' }))

    expect(screen.getByText('La junta se ha publicado')).toBeTruthy()
    expect(updateMeetingStatus).toHaveBeenCalledWith(8, 'published')
  })

  it('goes back to the saved data and returns to the documents step after saving the changes', async () => {
    updateMeeting.mockResolvedValue({ ...DRAFT_MEETING, title: 'Junta corregida' })
    await saveDraft()
    fireEvent.click(screen.getByRole('button', { name: 'Simular subida' }))

    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getByText('Paso inicial: 1')).toBeTruthy()
    expect(screen.getByText('Título: Junta nueva')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar y continuar' }))

    expect(await screen.findByText('Documentos de la junta 8: Orden del día')).toBeTruthy()
    expect(updateMeeting).toHaveBeenCalledWith(8, { title: 'Junta nueva' })
    expect(createMeeting).toHaveBeenCalledTimes(1)
  })
})
