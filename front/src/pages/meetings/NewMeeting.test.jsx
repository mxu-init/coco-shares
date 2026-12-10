import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NewMeeting from './NewMeeting'
import { createMeeting, updateMeeting } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({
  createMeeting: vi.fn(),
  updateMeeting: vi.fn(),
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
      <button onClick={() => onDocumentsChange([...documents, UPLOADED_DOCUMENT])}>Simular subida</button>
      <button onClick={onBack}>Anterior</button>
      {children}
    </div>
  ),
}))
vi.mock('../../components/MeetingNoticeEmailStep/MeetingNoticeEmailStep', () => ({
  default: ({ noticeEmail, onNoticeEmailChange, onBack, onNext }) => (
    <div>
      <p>{`Asunto del correo: ${noticeEmail.subject}`}</p>
      <button onClick={() => onNoticeEmailChange({ ...noticeEmail, subject: 'Asunto editado' })}>Editar asunto</button>
      <button onClick={onBack}>Volver a documentos desde el correo</button>
      <button onClick={onNext}>Ir a revisar</button>
    </div>
  ),
}))
vi.mock('../../components/MeetingReviewStep/MeetingReviewStep', () => ({
  default: ({ meeting, noticeEmail, onBack, onFinish, onPublished }) => (
    <div>
      <p>{`Revisión de ${meeting.title} con ${meeting.documents.length} documentos`}</p>
      <p>{`Correo en revisión: ${noticeEmail.subject}`}</p>
      <button onClick={onBack}>Volver al correo</button>
      <button onClick={() => onFinish(meeting)}>Guardar borrador</button>
      <button onClick={() => onPublished({ ...meeting, status: 'published' })}>Publicar junta</button>
    </div>
  ),
}))

const TEMPLATE_DOCUMENT = { id: 5, title: 'Boletín de representación (en blanco)' }
const UPLOADED_DOCUMENT = { id: 1, title: 'Orden del día' }

const DRAFT_MEETING = {
  id: 8,
  type: 'ordinary',
  title: 'Junta nueva',
  announcement: 'Anuncio',
  legal_terms: 'Marco legal',
  status: 'draft',
  calls: [{ call_number: 1, starts_at: '2027-06-22T08:00:00Z', location: 'Madrid', online_url: null }],
  documents: [TEMPLATE_DOCUMENT],
}

function ManagementPage() {
  const location = useLocation()
  return <p>{`Gestión: ${location.state.feedback.message}`}</p>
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

const goToReview = async () => {
  await saveDraft()
  fireEvent.click(screen.getByRole('button', { name: 'Simular subida' }))
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
  fireEvent.click(screen.getByRole('button', { name: 'Ir a revisar' }))
}

describe('NewMeeting', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('shows the five steps of the wizard', () => {
    renderPage()
    expect(screen.getByText('Pasos: Convocatorias, Datos de la junta, Documentos, Correo de convocatoria, Revisar y publicar')).toBeTruthy()
  })

  it('saves the draft and moves to the documents step of the new meeting', async () => {
    await saveDraft()

    expect(createMeeting).toHaveBeenCalledWith({ title: 'Junta nueva' })
    expect(screen.getByText('La junta se ha guardado como borrador')).toBeTruthy()
    expect(screen.getByText('Documentos de la junta 8: Boletín de representación (en blanco)')).toBeTruthy()
  })

  it('goes back to the saved data and updates the draft instead of creating another one', async () => {
    updateMeeting.mockResolvedValue({ ...DRAFT_MEETING, documents: [TEMPLATE_DOCUMENT, UPLOADED_DOCUMENT] })
    await saveDraft()
    fireEvent.click(screen.getByRole('button', { name: 'Simular subida' }))

    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))
    expect(screen.getByText('Paso inicial: 1')).toBeTruthy()
    expect(screen.getByText('Título: Junta nueva')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar y continuar' }))

    expect(await screen.findByText('Documentos de la junta 8: Boletín de representación (en blanco), Orden del día')).toBeTruthy()
    expect(updateMeeting).toHaveBeenCalledWith(8, { title: 'Junta nueva' })
    expect(createMeeting).toHaveBeenCalledTimes(1)
  })

  it('reviews the saved meeting with its documents and can go back to them', async () => {
    await goToReview()

    expect(screen.getByText('Revisión de Junta nueva con 2 documentos')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Volver al correo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Volver a documentos desde el correo' }))
    expect(screen.getByText('Documentos de la junta 8: Boletín de representación (en blanco), Orden del día')).toBeTruthy()
  })

  it('prepares the notice email from the saved meeting and keeps its changes until the review', async () => {
    await saveDraft()
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(screen.getByText('Asunto del correo: Convocatoria: Junta nueva')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Editar asunto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ir a revisar' }))

    expect(screen.getByText('Correo en revisión: Asunto editado')).toBeTruthy()
  })

  it('goes back to the meetings list with the draft message when keeping the draft', async () => {
    await goToReview()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))

    expect(screen.getByText('Gestión: La junta se ha guardado como borrador')).toBeTruthy()
  })

  it('goes back to the meetings list with the publication message after publishing', async () => {
    await goToReview()

    fireEvent.click(screen.getByRole('button', { name: 'Publicar junta' }))

    expect(screen.getByText('Gestión: La junta se ha publicado')).toBeTruthy()
  })
})
