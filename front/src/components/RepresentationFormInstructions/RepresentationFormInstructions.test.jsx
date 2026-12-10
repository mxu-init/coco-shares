import { cleanup, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it } from 'vitest'
import theme from '../../theme'
import RepresentationFormInstructions from './RepresentationFormInstructions'
import { MEETING_DOCUMENTS_SECTION_ID } from './meetingDocumentsSection'

const renderInstructions = ({ canSubmit = true } = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <RepresentationFormInstructions canSubmit={canSubmit} />
    </ThemeProvider>,
  )

describe('RepresentationFormInstructions', () => {
  afterEach(cleanup)

  it('explains how to send the representation form', () => {
    const { container } = renderInstructions()

    expect(container.textContent).toBe(
      'Si no va a asistir, descargue el boletín en blanco en Documentación, fírmelo y súbalo en PDF. Solo puede enviar un boletín por junta.',
    )
  })

  it('does not mention the upload to a user who cannot send the form', () => {
    const { container } = renderInstructions({ canSubmit: false })

    expect(container.textContent).toBe('Si no va a asistir, descargue el boletín en blanco en Documentación y fírmelo.')
  })

  it('links to the documents section of the meeting', () => {
    renderInstructions()

    expect(screen.getByRole('link', { name: 'Documentación' }).getAttribute('href')).toBe(
      `#${MEETING_DOCUMENTS_SECTION_ID}`,
    )
  })
})
