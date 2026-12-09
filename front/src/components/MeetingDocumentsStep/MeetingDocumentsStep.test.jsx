import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MeetingDocumentsStep from './MeetingDocumentsStep'

vi.mock('../../services/documentService', () => ({ downloadDocument: vi.fn() }))
vi.mock('../DocumentUpload/DocumentUpload', () => ({
  default: ({ meetingId, onDocumentUploaded }) => (
    <button onClick={() => onDocumentUploaded({ id: 5, title: 'Orden del día', uploaded_at: '2026-12-09T10:00:00Z' })}>
      {`Subir a la junta ${meetingId}`}
    </button>
  ),
}))
vi.mock('../DeleteDocumentAction/DeleteDocumentAction', () => ({
  default: ({ document, onDeleted }) => <button onClick={() => onDeleted(document.id)}>{`Borrar ${document.title}`}</button>,
}))

describe('MeetingDocumentsStep', () => {
  afterEach(cleanup)

  it('uploads to the saved meeting and lists the uploaded documents', () => {
    render(<MeetingDocumentsStep meetingId={8} />)

    expect(screen.getByText('Todavía no hay documentos.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Subir a la junta 8' }))

    expect(screen.getByText('Orden del día')).toBeTruthy()
  })

  it('removes a deleted document from the list', () => {
    render(<MeetingDocumentsStep meetingId={8} />)
    fireEvent.click(screen.getByRole('button', { name: 'Subir a la junta 8' }))

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Orden del día' }))

    expect(screen.queryByText('Orden del día')).toBeNull()
  })
})
