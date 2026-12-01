import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { sendRepresentationForm } from '../../services/representationFormService'
import CurrentMeeting from '../CurrentMeeting/CurrentMeeting'
import RepresentationFormUpload from './RepresentationFormUpload'
import { FILE_TOO_LARGE_MESSAGE, MAX_PDF_SIZE_BYTES, NOT_PDF_MESSAGE } from './representationFormRules'

vi.mock('../../services/representationFormService', () => ({ sendRepresentationForm: vi.fn() }))

const MEETING_ID = 7
const SELECT_FILE_LABEL = 'Seleccionar PDF'

const meeting = {
  id: MEETING_ID,
  type: 'ordinary',
  title: 'Junta General Ordinaria 2027',
  announcement: 'Anuncio de prueba',
  legal_terms: 'Marco legal de prueba',
  published_at: '2026-11-13T10:00:00Z',
  calls: [{ call_number: 1, starts_at: '2027-06-22T08:00:00Z', location: 'Madrid', online_url: null }],
  documents: [],
}

const shareholderUser = { role: 'user', shareholder: { id: 3 } }

const buildPdf = (name = 'boletin.pdf') => new File(['%PDF-1.4'], name, { type: 'application/pdf' })

const withTheme = (element) => <ThemeProvider theme={theme}>{element}</ThemeProvider>

const renderUpload = () => render(withTheme(<RepresentationFormUpload meetingId={MEETING_ID} />))

const selectFile = (file) =>
  fireEvent.change(screen.getByLabelText(SELECT_FILE_LABEL), { target: { files: [file] } })

const sendButton = () => screen.getByRole('button', { name: 'Enviar boletín' })

describe('RepresentationFormUpload', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('keeps the send button disabled until a PDF is selected', () => {
    renderUpload()

    expect(sendButton().disabled).toBe(true)
  })

  it('shows the selected PDF and enables the send button', () => {
    renderUpload()
    selectFile(buildPdf())

    expect(screen.getByText('boletin.pdf')).toBeTruthy()
    expect(sendButton().disabled).toBe(false)
  })

  it('rejects a file that is not a PDF', () => {
    renderUpload()
    selectFile(new File(['image'], 'foto.png', { type: 'image/png' }))

    expect(screen.getByRole('alert').textContent).toBe(NOT_PDF_MESSAGE)
    expect(sendButton().disabled).toBe(true)
  })

  it('rejects a PDF larger than the maximum size', () => {
    const largePdf = buildPdf('grande.pdf')
    Object.defineProperty(largePdf, 'size', { value: MAX_PDF_SIZE_BYTES + 1 })
    renderUpload()
    selectFile(largePdf)

    expect(screen.getByRole('alert').textContent).toBe(FILE_TOO_LARGE_MESSAGE)
    expect(sendButton().disabled).toBe(true)
  })

  it('lets the selected file be removed', () => {
    renderUpload()
    selectFile(buildPdf())
    fireEvent.click(screen.getByRole('button', { name: 'Quitar archivo' }))

    expect(screen.queryByText('boletin.pdf')).toBeNull()
    expect(sendButton().disabled).toBe(true)
  })

  it('sends the selected PDF and shows a confirmation', async () => {
    const pdf = buildPdf()
    sendRepresentationForm.mockResolvedValue({ id: 1, meeting_id: MEETING_ID, status: 'sent' })
    renderUpload()
    selectFile(pdf)
    fireEvent.click(sendButton())

    expect(await screen.findByText('Su boletín se ha enviado')).toBeTruthy()
    expect(sendRepresentationForm).toHaveBeenCalledWith(MEETING_ID, pdf)
    expect(screen.queryByRole('button', { name: 'Enviar boletín' })).toBeNull()
  })

  it('shows the error message when the form cannot be sent', async () => {
    const errorMessage = 'El plazo para enviar el boletín de representación ha terminado'
    sendRepresentationForm.mockRejectedValue(new Error(errorMessage))
    renderUpload()
    selectFile(buildPdf())
    fireEvent.click(sendButton())

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
    expect(sendButton().disabled).toBe(false)
  })
})

describe('Representation form section of the current meeting', () => {
  afterEach(cleanup)

  it('offers the upload to a shareholder', () => {
    render(withTheme(<CurrentMeeting meeting={meeting} currentUser={shareholderUser} />))

    expect(screen.getByLabelText(SELECT_FILE_LABEL)).toBeTruthy()
  })

  it.each([
    ['a manager', { role: 'manager', shareholder: null }],
    ['an admin', { role: 'admin', shareholder: null }],
    ['a user without shareholder record', { role: 'user', shareholder: null }],
  ])('does not offer the upload to %s', (_, currentUser) => {
    render(withTheme(<CurrentMeeting meeting={meeting} currentUser={currentUser} />))

    expect(screen.queryByLabelText(SELECT_FILE_LABEL)).toBeNull()
  })
})
