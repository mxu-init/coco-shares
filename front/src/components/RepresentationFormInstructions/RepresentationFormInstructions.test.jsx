import { cleanup, render, screen, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it } from 'vitest'
import theme from '../../theme'
import RepresentationFormInstructions from './RepresentationFormInstructions'
import { MEETING_DOCUMENTS_SECTION_ID } from './meetingDocumentsSection'

const TEMPLATE_NOT_AVAILABLE_MESSAGE =
  'La plantilla del boletín aún no está disponible. Vuelva a consultarlo más adelante.'

const renderInstructions = ({ canSubmit = true, hasDocuments = true } = {}) =>
  render(
    <ThemeProvider theme={theme}>
      <RepresentationFormInstructions canSubmit={canSubmit} hasDocuments={hasDocuments} />
    </ThemeProvider>,
  )

const getStepTexts = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map((step) => step.textContent)

describe('RepresentationFormInstructions', () => {
  afterEach(cleanup)

  it('lists the steps to send the representation form', () => {
    renderInstructions()

    expect(getStepTexts()).toEqual([
      'Descargue la plantilla del boletín en la sección Documentación.',
      'Rellénela y fírmela.',
      'Súbala en PDF en esta sección. Solo puede enviar un boletín por junta.',
    ])
  })

  it('does not show the upload step to a user who cannot send the form', () => {
    renderInstructions({ canSubmit: false })

    expect(getStepTexts()).toEqual([
      'Descargue la plantilla del boletín en la sección Documentación.',
      'Rellénela y fírmela.',
    ])
  })

  it('links to the documents section of the meeting', () => {
    renderInstructions()

    expect(screen.getByRole('link', { name: 'Documentación' }).getAttribute('href')).toBe(
      `#${MEETING_DOCUMENTS_SECTION_ID}`,
    )
  })

  it('warns that the template is not available when the meeting has no documents', () => {
    renderInstructions({ hasDocuments: false })

    expect(screen.getByText(TEMPLATE_NOT_AVAILABLE_MESSAGE)).toBeTruthy()
  })

  it('does not warn about the template when the meeting has documents', () => {
    renderInstructions()

    expect(screen.queryByText(TEMPLATE_NOT_AVAILABLE_MESSAGE)).toBeNull()
  })
})
