import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { deleteDocument, uploadDocument } from '../../services/documentService'
import { fetchCurrentMeeting } from '../../services/meetingService'
import Meetings from './Meetings'

vi.mock('../../services/meetingService', () => ({ fetchCurrentMeeting: vi.fn() }))
vi.mock('../../services/documentService', () => ({
  deleteDocument: vi.fn(),
  downloadDocument: vi.fn(),
  uploadDocument: vi.fn(),
}))
vi.mock('../../services/representationFormService', () => ({
  fetchMyRepresentationForm: vi.fn(),
  fetchReceivedRepresentationForms: vi.fn(() => new Promise(() => {})),
}))

const MANAGER = { role: 'manager' }
const UPLOADED_DOCUMENT = { id: 2, meeting_id: 1, title: 'Propuesta de acuerdos', uploaded_at: '2026-11-20T10:00:00Z' }

const SECTION_TITLES = [
  'Convocatorias',
  'Anuncio de convocatoria',
  'Marco legal',
  'Documentación',
  'Boletín de representación',
]

const currentMeeting = {
  id: 1,
  type: 'extraordinary',
  title: 'Junta General Extraordinaria 2026',
  announcement: 'Se convoca a los señores accionistas',
  legal_terms: 'Marco legal de prueba',
  published_at: '2026-11-13T10:00:00Z',
  calls: [
    {
      call_number: 1,
      starts_at: '2026-12-15T09:00:00Z',
      location: 'Madrid',
      online_url: 'https://meet.example.com',
    },
    { call_number: 2, starts_at: '2026-12-16T09:00:00Z', location: null, online_url: null },
  ],
  documents: [{ id: 1, title: 'Orden del día', uploaded_at: '2026-11-13T10:00:00Z' }],
}

const renderMeetings = (currentUser) =>
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <Meetings currentUser={currentUser} />
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('Meetings', () => {
  beforeEach(() => {
    fetchCurrentMeeting.mockResolvedValue({ meeting: currentMeeting, noMeetingMessage: null })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows a loading indicator while the meeting is being fetched', () => {
    fetchCurrentMeeting.mockReturnValue(new Promise(() => {}))
    renderMeetings()

    expect(screen.getByRole('progressbar', { name: 'Cargando la junta' })).toBeTruthy()
  })

  it('shows the meeting title and all its sections', async () => {
    renderMeetings()

    expect(await screen.findByRole('heading', { name: 'Junta General Extraordinaria 2026' })).toBeTruthy()
    SECTION_TITLES.forEach((sectionTitle) => {
      expect(screen.getByRole('heading', { name: sectionTitle })).toBeTruthy()
    })
  })

  it('shows the calls in Madrid time with their place or online access', async () => {
    renderMeetings()

    expect(await screen.findByText('Martes, 15 de diciembre de 2026')).toBeTruthy()
    expect(screen.getAllByText(', 10:00 h', { exact: false })).toHaveLength(2)
    expect(screen.getByText('Madrid')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Acceder online' }).getAttribute('href')).toBe(
      'https://meet.example.com',
    )
    expect(screen.getByText('El enlace telemático se publicará próximamente')).toBeTruthy()
  })

  it('shows the documents with their upload date', async () => {
    renderMeetings()

    expect(await screen.findByText('Orden del día')).toBeTruthy()
    expect(screen.getByText('PDF · subido el 13/11/2026')).toBeTruthy()
  })

  it('shows an informative message and a link to the history when there is no current meeting', async () => {
    const noMeetingMessage = 'A la fecha de hoy no se ha convocado ninguna junta.'
    fetchCurrentMeeting.mockResolvedValue({ meeting: null, noMeetingMessage })
    renderMeetings()

    expect(await screen.findByRole('heading', { name: 'No hay ninguna junta convocada' })).toBeTruthy()
    expect(screen.getByText(noMeetingMessage)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver histórico de juntas' }).getAttribute('href')).toBe(
      '/meetings/history',
    )
    expect(screen.queryByRole('heading', { name: 'Convocatorias' })).toBeNull()
  })

  it('shows the error message when the meeting cannot be loaded', async () => {
    const errorMessage = 'No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'
    fetchCurrentMeeting.mockRejectedValue(new Error(errorMessage))
    renderMeetings()

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
  })

  it('adds the uploaded document to the list', async () => {
    uploadDocument.mockResolvedValue(UPLOADED_DOCUMENT)
    renderMeetings(MANAGER)
    fireEvent.click(await screen.findByRole('button', { name: 'Subir documento' }))
    const dialog = screen.getByRole('dialog', { name: 'Subir documento' })

    fireEvent.change(within(dialog).getByLabelText('Título del documento'), {
      target: { value: UPLOADED_DOCUMENT.title },
    })
    fireEvent.change(within(dialog).getByLabelText('Archivo PDF'), {
      target: { files: [new File(['%PDF-1.7'], 'propuesta.pdf', { type: 'application/pdf' })] },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Subir documento' }))
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Cerrar' }))

    expect(await screen.findByRole('button', { name: `Descargar ${UPLOADED_DOCUMENT.title}` })).toBeTruthy()
    expect(uploadDocument).toHaveBeenCalledWith(1, expect.objectContaining({ title: UPLOADED_DOCUMENT.title }), expect.any(Function))
  })

  it('removes the deleted document from the list', async () => {
    deleteDocument.mockResolvedValue()
    renderMeetings(MANAGER)
    fireEvent.click(await screen.findByRole('button', { name: 'Borrar «Orden del día»' }))

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }))

    await waitFor(() => expect(screen.queryByText('Orden del día')).toBeNull())
    expect(deleteDocument).toHaveBeenCalledWith(1)
  })
})
