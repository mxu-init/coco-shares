import { cleanup, render, screen } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import theme from '../../theme'
import MeetingsTabs from './MeetingsTabs'

const renderTabs = (path) =>
  render(
    <ThemeProvider theme={theme}>
      <MemoryRouter initialEntries={[path]}>
        <MeetingsTabs />
      </MemoryRouter>
    </ThemeProvider>,
  )

const getTab = (name) => screen.getByRole('tab', { name })

describe('MeetingsTabs', () => {
  afterEach(cleanup)

  it('links each tab to its section', () => {
    renderTabs('/meetings')

    expect(getTab('Junta actual').getAttribute('href')).toBe('/meetings')
    expect(getTab('Histórico de juntas').getAttribute('href')).toBe('/meetings/history')
  })

  it('marks the current meeting tab as selected on the meetings page', () => {
    renderTabs('/meetings')

    expect(getTab('Junta actual').getAttribute('aria-selected')).toBe('true')
    expect(getTab('Histórico de juntas').getAttribute('aria-selected')).toBe('false')
  })

  it('marks the history tab as selected on the history page', () => {
    renderTabs('/meetings/history')

    expect(getTab('Junta actual').getAttribute('aria-selected')).toBe('false')
    expect(getTab('Histórico de juntas').getAttribute('aria-selected')).toBe('true')
  })
})
