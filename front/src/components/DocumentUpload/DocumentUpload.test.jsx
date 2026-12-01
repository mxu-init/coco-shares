import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import DocumentUpload from './DocumentUpload'
import { uploadDocument } from '../../services/documentService'
import {
  FILE_TOO_LARGE_MESSAGE,
  INVALID_FILE_TYPE_MESSAGE,
  MAX_FILE_SIZE_BYTES,
  REQUIRED_FILE_MESSAGE,
  REQUIRED_TITLE_MESSAGE,
} from './documentUploadValidation'

vi.mock('../../services/documentService', () => ({ uploadDocument: vi.fn() }))

const MEETING_ID = 4
const TITLE_LABEL = 'Título del documento'
const SUBMIT_BUTTON = 'Subir documento'
const SUCCESS_MESSAGE = 'El documento se ha subido correctamente.'
const UPLOADED_DOCUMENT = { id: 9, meeting_id: MEETING_ID, title: 'Orden del día' }

const buildFile = (name, type, size = 1024) => {
  const file = new File(['%PDF-1.7'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

const PDF_FILE = buildFile('orden-del-dia.pdf', 'application/pdf')

const renderUpload = () => {
  const onDocumentUploaded = vi.fn()
  render(<DocumentUpload meetingId={MEETING_ID} onDocumentUploaded={onDocumentUploaded} />)
  return onDocumentUploaded
}

const fillTitle = (title) => fireEvent.change(screen.getByLabelText(TITLE_LABEL), { target: { value: title } })

const selectFile = (file) => fireEvent.change(screen.getByLabelText('Archivo PDF'), { target: { files: [file] } })

const submit = () => fireEvent.click(screen.getByRole('button', { name: SUBMIT_BUTTON }))

describe('DocumentUpload', () => {
  beforeEach(() => {
    uploadDocument.mockReset()
  })

  afterEach(cleanup)

  it('rejects a file that is not a PDF', () => {
    renderUpload()

    selectFile(buildFile('acta.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'))

    expect(screen.getByText(INVALID_FILE_TYPE_MESSAGE)).toBeTruthy()
    expect(screen.queryByText('acta.docx')).toBeNull()
  })

  it('rejects a PDF larger than 25 MB', () => {
    renderUpload()

    selectFile(buildFile('informe.pdf', 'application/pdf', MAX_FILE_SIZE_BYTES + 1))

    expect(screen.getByText(FILE_TOO_LARGE_MESSAGE)).toBeTruthy()
    expect(screen.queryByText('informe.pdf')).toBeNull()
  })

  it('accepts a PDF of exactly 25 MB', () => {
    renderUpload()

    selectFile(buildFile('informe.pdf', 'application/pdf', MAX_FILE_SIZE_BYTES))

    expect(screen.getByText('informe.pdf')).toBeTruthy()
    expect(screen.queryByText(FILE_TOO_LARGE_MESSAGE)).toBeNull()
  })

  it('asks for the title and the file before uploading', () => {
    renderUpload()

    submit()

    expect(screen.getByText(REQUIRED_TITLE_MESSAGE)).toBeTruthy()
    expect(screen.getByText(REQUIRED_FILE_MESSAGE)).toBeTruthy()
    expect(uploadDocument).not.toHaveBeenCalled()
  })

  it('hides the title error once the title is typed', () => {
    renderUpload()
    submit()

    fillTitle('Orden del día')

    expect(screen.queryByText(REQUIRED_TITLE_MESSAGE)).toBeNull()
  })

  it('shows the size of the selected file', () => {
    renderUpload()

    selectFile(buildFile('acta.pdf', 'application/pdf', 512 * 1024))

    expect(screen.getByText('512 KB')).toBeTruthy()
  })

  it('lets the selected file be removed', () => {
    renderUpload()
    selectFile(PDF_FILE)

    fireEvent.click(screen.getByRole('button', { name: 'Quitar archivo' }))

    expect(screen.queryByText('orden-del-dia.pdf')).toBeNull()
    expect(screen.getByRole('button', { name: 'Seleccionar archivo' })).toBeTruthy()
  })

  it('uploads the document and clears the form', async () => {
    uploadDocument.mockResolvedValue(UPLOADED_DOCUMENT)
    const onDocumentUploaded = renderUpload()
    fillTitle('  Orden del día  ')
    selectFile(PDF_FILE)

    submit()

    expect(await screen.findByText(SUCCESS_MESSAGE)).toBeTruthy()
    expect(uploadDocument).toHaveBeenCalledWith(
      MEETING_ID,
      { title: 'Orden del día', file: PDF_FILE },
      expect.any(Function),
    )
    expect(onDocumentUploaded).toHaveBeenCalledWith(UPLOADED_DOCUMENT)
    expect(screen.getByLabelText(TITLE_LABEL).value).toBe('')
    expect(screen.queryByText('orden-del-dia.pdf')).toBeNull()
  })

  it('shows the progress while the document is uploading', async () => {
    let finishUpload
    uploadDocument.mockImplementation((meetingId, documentData, onProgress) => {
      onProgress(40)
      return new Promise((resolve) => {
        finishUpload = () => resolve(UPLOADED_DOCUMENT)
      })
    })
    renderUpload()
    fillTitle('Orden del día')
    selectFile(PDF_FILE)

    submit()

    expect(await screen.findByText('Subiendo… 40 %')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('40')
    expect(screen.getByRole('button', { name: 'Subiendo…' }).disabled).toBe(true)

    finishUpload()

    await waitFor(() => expect(screen.queryByRole('progressbar')).toBeNull())
  })

  it('shows the error of the server and keeps the form', async () => {
    uploadDocument.mockRejectedValue(new Error('El archivo debe ser un PDF'))
    renderUpload()
    fillTitle('Orden del día')
    selectFile(PDF_FILE)

    submit()

    expect(await screen.findByText('El archivo debe ser un PDF')).toBeTruthy()
    expect(screen.getByLabelText(TITLE_LABEL).value).toBe('Orden del día')
    expect(screen.getByText('orden-del-dia.pdf')).toBeTruthy()
  })
})
