import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import { sendRepresentationForm } from '../../services/representationFormService'
import RepresentationFormUpload from './RepresentationFormUpload'
import {
  FILE_TOO_LARGE_MESSAGE,
  INVALID_FILE_TYPE_MESSAGE,
  MAX_FILE_SIZE_BYTES,
} from '../DocumentUpload/documentUploadValidation'

vi.mock('../../services/representationFormService', () => ({ sendRepresentationForm: vi.fn() }))

const MEETING_ID = 7
const SELECT_FILE_LABEL = 'Seleccionar PDF'

const buildPdf = (name = 'boletin.pdf') => new File(['%PDF-1.4'], name, { type: 'application/pdf' })

const withTheme = (element) => <ThemeProvider theme={theme}>{element}</ThemeProvider>

const renderUpload = (props = {}) => render(withTheme(<RepresentationFormUpload meetingId={MEETING_ID} {...props} />))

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

    expect(screen.getByRole('alert').textContent).toBe(INVALID_FILE_TYPE_MESSAGE)
    expect(sendButton().disabled).toBe(true)
  })

  it('rejects a PDF larger than the maximum size', () => {
    const largePdf = buildPdf('grande.pdf')
    Object.defineProperty(largePdf, 'size', { value: MAX_FILE_SIZE_BYTES + 1 })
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

  it('sends the selected PDF and passes the sent form to the parent', async () => {
    const pdf = buildPdf()
    const sentForm = { id: 1, meeting_id: MEETING_ID, status: 'sent' }
    const onSent = vi.fn()
    sendRepresentationForm.mockResolvedValue(sentForm)
    renderUpload({ onSent })
    selectFile(pdf)
    fireEvent.click(sendButton())

    await waitFor(() => expect(onSent).toHaveBeenCalledWith(sentForm))
    expect(sendRepresentationForm).toHaveBeenCalledWith(MEETING_ID, pdf)
  })

  it('shows the error message and warns the parent when the form cannot be sent', async () => {
    const errorMessage = 'El plazo para enviar el boletín de representación ha terminado'
    const onSendFailed = vi.fn()
    sendRepresentationForm.mockRejectedValue(new Error(errorMessage))
    renderUpload({ onSendFailed })
    selectFile(buildPdf())
    fireEvent.click(sendButton())

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
    expect(sendButton().disabled).toBe(false)
    expect(onSendFailed).toHaveBeenCalledTimes(1)
  })

  it('tells which file is selected', () => {
    const onFileSelected = vi.fn()
    const pdf = buildPdf()
    renderUpload({ onFileSelected })
    selectFile(pdf)
    fireEvent.click(screen.getByRole('button', { name: 'Quitar archivo' }))

    expect(onFileSelected.mock.calls).toEqual([[pdf], [null]])
  })

  it('accepts a PDF dropped on the upload box', () => {
    renderUpload()
    fireEvent.drop(screen.getByRole('group', { name: 'Zona para soltar el boletín' }), { dataTransfer: { files: [buildPdf()] } })

    expect(screen.getByText('boletin.pdf')).toBeTruthy()
    expect(sendButton().disabled).toBe(false)
  })

  it('rejects a dropped file that is not a PDF', () => {
    renderUpload()
    const textFile = new File(['texto'], 'notas.txt', { type: 'text/plain' })
    fireEvent.drop(screen.getByRole('group', { name: 'Zona para soltar el boletín' }), { dataTransfer: { files: [textFile] } })

    expect(screen.getByRole('alert').textContent).toBe(INVALID_FILE_TYPE_MESSAGE)
    expect(sendButton().disabled).toBe(true)
  })

  it('uses the submit label it receives', () => {
    renderUpload({ submitLabel: 'Reenviar boletín' })

    expect(screen.getByRole('button', { name: 'Reenviar boletín' })).toBeTruthy()
  })
})
