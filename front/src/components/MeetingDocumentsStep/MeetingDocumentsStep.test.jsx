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

const UPLOADED_DOCUMENT = { id: 5, title: 'Orden del día', uploaded_at: '2026-12-09T10:00:00Z' }

const renderStep = (props) =>
  render(
    <MeetingDocumentsStep meetingId={8} documents={[]} onDocumentUploaded={vi.fn()} onDocumentDeleted={vi.fn()} {...props} />,
  )

describe('MeetingDocumentsStep', () => {
  afterEach(cleanup)

  it('uploads to the saved meeting and reports the uploaded document', () => {
    const onDocumentUploaded = vi.fn()
    renderStep({ onDocumentUploaded })

    expect(screen.getByText('Todavía no hay documentos.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Subir a la junta 8' }))

    expect(onDocumentUploaded).toHaveBeenCalledWith(UPLOADED_DOCUMENT)
  })

  it('lists the documents and reports a deleted one', () => {
    const onDocumentDeleted = vi.fn()
    renderStep({ documents: [UPLOADED_DOCUMENT], onDocumentDeleted })

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Orden del día' }))

    expect(onDocumentDeleted).toHaveBeenCalledWith(5)
  })
})
