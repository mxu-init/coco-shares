import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import MeetingDetails from './MeetingDetails'

vi.mock('../../services/documentService', () => ({ deleteDocument: vi.fn() }))

const MEETING = {
  title: 'Junta ordinaria 2026',
  phase: 'historic',
  calls: [],
  announcement: 'Anuncio',
  legal_terms: 'Marco legal',
  documents: [{ id: 9, title: 'Orden del día', uploaded_at: '2026-11-30T10:00:00Z' }],
}

describe('MeetingDetails', () => {
  afterEach(cleanup)

  it('shows the documents without the delete action by default', () => {
    render(<MeetingDetails meeting={MEETING} />)

    expect(screen.getByText('Orden del día')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Borrar «Orden del día»' })).toBeNull()
  })

  it('shows the delete action when documents can be deleted', () => {
    render(<MeetingDetails meeting={MEETING} onDocumentDeleted={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Borrar «Orden del día»' })).toBeTruthy()
  })
})
