import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MeetingDocumentsStep from './MeetingDocumentsStep'

vi.mock('../../services/documentService', () => ({ downloadDocument: vi.fn() }))
vi.mock('../DocumentUpload/DocumentUpload', () => ({
  default: ({ meetingId, onDocumentUploaded }) => (
    <button onClick={() => onDocumentUploaded(UPLOADED_DOCUMENT)}>{`Subir a la junta ${meetingId}`}</button>
  ),
}))
vi.mock('../DeleteDocumentAction/DeleteDocumentAction', () => ({
  default: ({ document, onDeleted }) => <button onClick={() => onDeleted(document.id)}>{`Borrar ${document.title}`}</button>,
}))

const SAVED_DOCUMENT = { id: 4, title: 'Convocatoria', uploaded_at: '2026-12-01T10:00:00Z' }
const UPLOADED_DOCUMENT = { id: 5, title: 'Orden del día', uploaded_at: '2026-12-09T10:00:00Z' }

const renderStep = (props) =>
  render(
    <MeetingDocumentsStep meetingId={8} documents={[SAVED_DOCUMENT]} onDocumentsChange={vi.fn()} onBack={vi.fn()} {...props}>
      <button>Finalizar</button>
    </MeetingDocumentsStep>,
  )

describe('MeetingDocumentsStep', () => {
  afterEach(cleanup)

  it('marks the documents step as active and shows the meeting documents and the actions', () => {
    renderStep()

    expect(screen.getByText('Documentos', { selector: '.MuiStepLabel-label.Mui-active' })).toBeTruthy()
    expect(screen.getByText('Convocatoria')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeTruthy()
  })

  it('adds an uploaded document to the meeting documents', () => {
    const onDocumentsChange = vi.fn()
    renderStep({ onDocumentsChange })

    fireEvent.click(screen.getByRole('button', { name: 'Subir a la junta 8' }))

    expect(onDocumentsChange).toHaveBeenCalledWith([SAVED_DOCUMENT, UPLOADED_DOCUMENT])
  })

  it('removes a deleted document from the meeting documents', () => {
    const onDocumentsChange = vi.fn()
    renderStep({ onDocumentsChange })

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Convocatoria' }))

    expect(onDocumentsChange).toHaveBeenCalledWith([])
  })

  it('goes back to the previous step', () => {
    const onBack = vi.fn()
    renderStep({ onBack })

    fireEvent.click(screen.getByRole('button', { name: 'Anterior' }))

    expect(onBack).toHaveBeenCalled()
  })
})
