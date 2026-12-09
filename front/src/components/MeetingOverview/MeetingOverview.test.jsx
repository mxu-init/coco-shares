import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { MEETING_DOCUMENTS_SECTION_ID } from '../RepresentationFormInstructions/meetingDocumentsSection'
import { fetchMyRepresentationForm } from '../../services/representationFormService'
import MeetingOverview from './MeetingOverview'

vi.mock('../../services/representationFormService', () => ({
  fetchMyRepresentationForm: vi.fn(),
  fetchReceivedRepresentationForms: vi.fn(() => new Promise(() => {})),
  sendRepresentationForm: vi.fn(),
}))

const UPLOAD_STEP = 'Súbala en PDF en esta sección. Solo puede enviar un boletín por junta.'
const TEMPLATE_NOT_AVAILABLE_MESSAGE =
  'La plantilla del boletín aún no está disponible. Vuelva a consultarlo más adelante.'

const meeting = {
  id: 7,
  type: 'ordinary',
  title: 'Junta General Ordinaria 2027',
  announcement: 'Anuncio de prueba',
  legal_terms: 'Marco legal de prueba',
  published_at: '2026-11-13T10:00:00Z',
  calls: [{ call_number: 1, starts_at: '2027-06-22T08:00:00Z', location: 'Madrid', online_url: null }],
  documents: [
    {
      id: 1,
      title: 'Boletín de representación – plantilla',
      uploaded_at: '2026-11-14T09:00:00Z',
    },
  ],
}

const renderOverview = (overviewMeeting, currentUser, phase = 'current') =>
  render(
    <ThemeProvider theme={theme}>
      <MeetingOverview
        meeting={overviewMeeting}
        phase={phase}
        currentUser={currentUser}
        onDocumentUploaded={vi.fn()}
        onDocumentDeleted={vi.fn()}
      />
    </ThemeProvider>,
  )

describe('Representation form instructions in the current meeting', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('links to the section where the blank form can be downloaded', () => {
    renderOverview(meeting, { role: 'admin' })

    const documentsSection = document.getElementById(MEETING_DOCUMENTS_SECTION_ID)
    expect(within(documentsSection).getByRole('heading', { name: 'Documentación' })).toBeTruthy()
    expect(within(documentsSection).getByText('Boletín de representación – plantilla')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Documentación' }).getAttribute('href')).toBe(
      `#${MEETING_DOCUMENTS_SECTION_ID}`,
    )
  })

  it('shows the upload step to a shareholder', () => {
    fetchMyRepresentationForm.mockReturnValue(new Promise(() => {}))
    renderOverview(meeting, { role: 'user', shareholder: { id: 3 } })

    expect(screen.getByText(UPLOAD_STEP)).toBeTruthy()
  })

  it.each([
    ['a manager', { role: 'manager' }],
    ['an admin', { role: 'admin' }],
  ])('does not show the upload step to %s', (_, currentUser) => {
    renderOverview(meeting, currentUser)

    expect(screen.queryByText(UPLOAD_STEP)).toBeNull()
    expect(fetchMyRepresentationForm).not.toHaveBeenCalled()
  })

  it('warns that the template is not available when the meeting has no documents', () => {
    renderOverview({ ...meeting, documents: [] }, { role: 'admin' })

    expect(screen.getByText(TEMPLATE_NOT_AVAILABLE_MESSAGE)).toBeTruthy()
  })
})

describe('Meeting management in the current meeting', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it.each([
    ['a manager', { role: 'manager' }],
    ['an admin', { role: 'admin' }],
  ])('lets %s upload and delete documents and see the received forms', (_, currentUser) => {
    renderOverview(meeting, currentUser)

    expect(screen.getByRole('button', { name: 'Subir documento' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Borrar «Boletín de representación – plantilla»' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Boletines recibidos' })).toBeTruthy()
  })

  it('does not let a shareholder upload or delete documents nor see the received forms', () => {
    fetchMyRepresentationForm.mockReturnValue(new Promise(() => {}))
    renderOverview(meeting, { role: 'user', shareholder: { id: 3 } })

    expect(screen.queryByRole('button', { name: 'Subir documento' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Borrar/ })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Boletines recibidos' })).toBeNull()
  })

  it('opens the upload dialog for the meeting', () => {
    renderOverview(meeting, { role: 'manager' })

    fireEvent.click(screen.getByRole('button', { name: 'Subir documento' }))

    const dialog = screen.getByRole('dialog', { name: 'Subir documento' })
    expect(within(dialog).getByText(meeting.title)).toBeTruthy()
    expect(within(dialog).getByLabelText('Título del documento')).toBeTruthy()
  })
})

describe('Meeting overview by phase', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('does not offer the representation form in a historic meeting', () => {
    fetchMyRepresentationForm.mockReturnValue(new Promise(() => {}))
    renderOverview(meeting, { role: 'user', shareholder: { id: 3 } }, 'historic')

    expect(screen.queryByRole('heading', { name: 'Boletín de representación' })).toBeNull()
    expect(fetchMyRepresentationForm).not.toHaveBeenCalled()
  })

  it('does not show the online access nor the next call in a historic meeting', () => {
    renderOverview(meeting, { role: 'user' }, 'historic')

    expect(screen.queryByText('El enlace telemático se publicará próximamente')).toBeNull()
  })

  it('lets a manager upload documents to a historic meeting and see its received forms', () => {
    renderOverview(meeting, { role: 'manager' }, 'historic')

    expect(screen.getByRole('button', { name: 'Subir documento' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Boletines recibidos' })).toBeTruthy()
  })

  it('does not show received forms in a draft', () => {
    renderOverview(meeting, { role: 'manager' }, 'draft')

    expect(screen.getByRole('button', { name: 'Subir documento' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Boletines recibidos' })).toBeNull()
    expect(screen.getByText('El enlace telemático se publicará próximamente')).toBeTruthy()
  })
})
