import { cleanup, render, screen, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, describe, expect, it } from 'vitest'
import theme from '../../theme'
import CurrentMeeting from '../CurrentMeeting/CurrentMeeting'
import RepresentationFormInstructions from './RepresentationFormInstructions'
import { MEETING_DOCUMENTS_SECTION_ID } from './meetingDocumentsSection'

const meeting = {
  id: 7,
  type: 'ordinary',
  title: 'Junta General Ordinaria 2027',
  announcement: 'Anuncio de prueba',
  legal_terms: 'Marco legal de prueba',
  published_at: '2026-11-13T10:00:00Z',
  calls: [{ call_number: 1, starts_at: '2027-06-22T08:00:00Z', location: 'Madrid', online_url: null }],
  documents: [
    {
      id: 1,
      title: 'Boletín de representación – plantilla',
      uploaded_at: '2026-11-14T09:00:00Z',
    },
  ],
}

const withTheme = (element) => <ThemeProvider theme={theme}>{element}</ThemeProvider>

describe('RepresentationFormInstructions', () => {
  afterEach(cleanup)

  it('lists the steps to send the representation form', () => {
    render(withTheme(<RepresentationFormInstructions />))

    const steps = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(steps.map((step) => step.textContent)).toEqual([
      'Descargue la plantilla del boletín en la sección Documentación.',
      'Rellénela y fírmela.',
      'Súbala en PDF en esta sección. Solo puede enviar un boletín por junta.',
    ])
  })

  it('links to the documents section of the meeting', () => {
    render(withTheme(<RepresentationFormInstructions />))

    expect(screen.getByRole('link', { name: 'Documentación' }).getAttribute('href')).toBe(
      `#${MEETING_DOCUMENTS_SECTION_ID}`,
    )
  })
})

describe('Representation form instructions in the current meeting', () => {
  afterEach(cleanup)

  it('links to the section where the blank form can be downloaded', () => {
    render(withTheme(<CurrentMeeting meeting={meeting} />))

    const documentsSection = document.getElementById(MEETING_DOCUMENTS_SECTION_ID)
    expect(within(documentsSection).getByRole('heading', { name: 'Documentación' })).toBeTruthy()
    expect(within(documentsSection).getByText('Boletín de representación – plantilla')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Documentación' }).getAttribute('href')).toBe(
      `#${MEETING_DOCUMENTS_SECTION_ID}`,
    )
  })
})
