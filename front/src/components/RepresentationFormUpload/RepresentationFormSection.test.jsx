import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { fetchMyRepresentationForm, sendRepresentationForm } from '../../services/representationFormService'
import MeetingOverview from '../MeetingOverview/MeetingOverview'
import RepresentationFormSection from './RepresentationFormSection'

vi.mock('../../services/representationFormService', () => ({
  fetchMyRepresentationForm: vi.fn(),
  fetchReceivedRepresentationForms: vi.fn(() => new Promise(() => {})),
  sendRepresentationForm: vi.fn(),
}))

const MEETING_ID = 7
const DEADLINE = '2026-12-15T00:00:00+01:00'
const DEADLINE_TEXT = 'lunes, 14 de diciembre de 2026 a las 23:59 h'
const SENT_AT = '2026-11-20T11:50:00Z'
const SENT_AT_TEXT = '20/11/2026 a las 12:50 h'
const SELECT_FILE_LABEL = 'Seleccionar PDF'

const meeting = {
  id: MEETING_ID,
  type: 'ordinary',
  title: 'Junta General Ordinaria 2027',
  announcement: 'Anuncio de prueba',
  legal_terms: 'Marco legal de prueba',
  published_at: '2026-11-13T10:00:00Z',
  calls: [{ call_number: 1, starts_at: '2026-12-15T09:00:00Z', location: 'Madrid', online_url: null }],
  documents: [],
}

const buildRepresentationForm = (changes = {}) => ({
  meeting_id: MEETING_ID,
  status: null,
  sent_at: null,
  deadline: DEADLINE,
  can_submit: true,
  ...changes,
})

const buildPdf = () => new File(['%PDF-1.4'], 'boletin.pdf', { type: 'application/pdf' })

const withTheme = (element) => <ThemeProvider theme={theme}>{element}</ThemeProvider>

const renderSection = () => render(withTheme(<RepresentationFormSection meetingId={MEETING_ID} />))

const sendPdf = async (buttonName) => {
  fireEvent.change(await screen.findByLabelText(SELECT_FILE_LABEL), { target: { files: [buildPdf()] } })
  fireEvent.click(screen.getByRole('button', { name: buttonName }))
}

describe('RepresentationFormSection', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows a loading indicator while the status is being fetched', () => {
    fetchMyRepresentationForm.mockReturnValue(new Promise(() => {}))
    renderSection()

    expect(screen.getByRole('progressbar', { name: 'Cargando el estado del boletín' })).toBeTruthy()
  })

  it('shows a pending form with its deadline and the upload', async () => {
    fetchMyRepresentationForm.mockResolvedValue(buildRepresentationForm())
    renderSection()

    expect(await screen.findByText('Pendiente')).toBeTruthy()
    expect(screen.getByText(`Puede enviarlo hasta el ${DEADLINE_TEXT}.`)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Enviar boletín' })).toBeTruthy()
    expect(fetchMyRepresentationForm).toHaveBeenCalledWith(MEETING_ID)
  })

  it('shows the form as ready to send once a PDF is selected', async () => {
    fetchMyRepresentationForm.mockResolvedValue(buildRepresentationForm())
    renderSection()
    fireEvent.change(await screen.findByLabelText(SELECT_FILE_LABEL), { target: { files: [buildPdf()] } })

    expect(screen.getByText('Listo para enviar')).toBeTruthy()
    expect(screen.queryByText('Pendiente')).toBeNull()
  })

  it('shows a sent form without the upload', async () => {
    fetchMyRepresentationForm.mockResolvedValue(
      buildRepresentationForm({ status: 'sent', sent_at: SENT_AT, can_submit: false }),
    )
    renderSection()

    expect(await screen.findByText('Enviado')).toBeTruthy()
    expect(screen.getByText('Su boletín se ha enviado')).toBeTruthy()
    expect(screen.getByText(`Se recibió el ${SENT_AT_TEXT} y se ha remitido por correo a la sociedad.`)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Enviar boletín' }).disabled).toBe(true)
    expect(screen.queryByLabelText(SELECT_FILE_LABEL)).toBeNull()
  })

  it('offers to send again a form that failed', async () => {
    fetchMyRepresentationForm.mockResolvedValue(buildRepresentationForm({ status: 'failed', sent_at: SENT_AT }))
    renderSection()

    expect(await screen.findByText('Error en el envío')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reenviar boletín' })).toBeTruthy()
  })

  it('hides the upload once the deadline has passed', async () => {
    fetchMyRepresentationForm.mockResolvedValue(buildRepresentationForm({ can_submit: false }))
    renderSection()

    expect(await screen.findByText('Plazo cerrado')).toBeTruthy()
    expect(screen.getByText(`El plazo para enviar el boletín terminó el ${DEADLINE_TEXT}.`)).toBeTruthy()
    expect(screen.queryByLabelText(SELECT_FILE_LABEL)).toBeNull()
  })

  it('shows the error message when the status cannot be loaded', async () => {
    const errorMessage = 'No se ha podido cargar el estado de su boletín. Inténtelo de nuevo más tarde.'
    fetchMyRepresentationForm.mockRejectedValue(new Error(errorMessage))
    renderSection()

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
  })

  it('shows the form as sent right after sending it', async () => {
    fetchMyRepresentationForm.mockResolvedValue(buildRepresentationForm())
    sendRepresentationForm.mockResolvedValue({ id: 1, meeting_id: MEETING_ID, status: 'sent', sent_at: SENT_AT })
    renderSection()
    await sendPdf('Enviar boletín')

    expect(await screen.findByText('Enviado')).toBeTruthy()
    expect(screen.queryByLabelText(SELECT_FILE_LABEL)).toBeNull()
    expect(fetchMyRepresentationForm).toHaveBeenCalledTimes(1)
  })

  it('reloads the status when sending fails', async () => {
    const errorMessage = 'No hay ningún destinatario configurado'
    fetchMyRepresentationForm
      .mockResolvedValueOnce(buildRepresentationForm())
      .mockResolvedValueOnce(buildRepresentationForm({ status: 'failed', sent_at: SENT_AT }))
    sendRepresentationForm.mockRejectedValue(new Error(errorMessage))
    renderSection()
    await sendPdf('Enviar boletín')

    expect(await screen.findByText('Error en el envío')).toBeTruthy()
    expect(screen.getByText(errorMessage)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reenviar boletín' })).toBeTruthy()
    expect(fetchMyRepresentationForm).toHaveBeenCalledTimes(2)
  })
})

describe('Representation form section of the current meeting', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it.each([
    ['a shareholder', { role: 'user', shareholder: { id: 3 } }],
    ['a manager with a shareholder record', { role: 'manager', shareholder: { id: 4 } }],
    ['an admin with a shareholder record', { role: 'admin', shareholder: { id: 5 } }],
  ])('is shown to %s', async (_, currentUser) => {
    fetchMyRepresentationForm.mockResolvedValue(buildRepresentationForm())
    render(withTheme(<MeetingOverview meeting={meeting} phase="current" currentUser={currentUser} />))

    expect(await screen.findByText('Pendiente')).toBeTruthy()
  })

  it.each([
    ['a manager without shareholder record', { role: 'manager', shareholder: null }],
    ['an admin without shareholder record', { role: 'admin', shareholder: null }],
    ['a user without shareholder record', { role: 'user', shareholder: null }],
  ])('is not shown to %s', (_, currentUser) => {
    render(withTheme(<MeetingOverview meeting={meeting} phase="current" currentUser={currentUser} />))

    expect(screen.queryByLabelText(SELECT_FILE_LABEL)).toBeNull()
    expect(fetchMyRepresentationForm).not.toHaveBeenCalled()
  })
})
