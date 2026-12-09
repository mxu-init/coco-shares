import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import MeetingSummaryCard from './MeetingSummaryCard'

vi.mock('../../services/documentService', () => ({
  deleteDocument: vi.fn(),
  downloadDocument: vi.fn(),
  uploadDocument: vi.fn(),
}))

const MEETING = {
  id: 4,
  type: 'extraordinary',
  title: 'Junta General Extraordinaria 2026',
  last_call_at: '2026-03-11T09:00:00Z',
  documents: [{ id: 1, title: 'Convocatoria', uploaded_at: '2026-02-09T10:00:00Z' }],
}

const renderCard = (props = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter>
        <MeetingSummaryCard meeting={MEETING} onDocumentUploaded={vi.fn()} onDocumentDeleted={vi.fn()} {...props} />
      </MemoryRouter>
    </ThemeProvider>,
  )

describe('MeetingSummaryCard', () => {
  afterEach(cleanup)

  it('shows the type, the title linked to the detail, the date it was held and its documents', () => {
    renderCard()

    expect(screen.getByText('Extraordinaria')).toBeTruthy()
    expect(screen.getByRole('link', { name: MEETING.title }).getAttribute('href')).toBe('/meetings/4')
    expect(screen.getByText('Celebrada el 11/03/2026')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Descargar Convocatoria' })).toBeTruthy()
  })

  it('does not let a shareholder upload or delete documents', () => {
    renderCard()

    expect(screen.queryByRole('button', { name: 'Subir documento' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Borrar «Convocatoria»' })).toBeNull()
  })

  it('lets a manager open the upload dialog for the meeting and delete documents', () => {
    renderCard({ canManageDocuments: true })

    expect(screen.getByRole('button', { name: 'Borrar «Convocatoria»' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Subir documento' }))

    const dialog = screen.getByRole('dialog', { name: 'Subir documento' })
    expect(within(dialog).getByText(MEETING.title)).toBeTruthy()
  })
})
