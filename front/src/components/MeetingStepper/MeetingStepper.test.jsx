import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MeetingStepper from './MeetingStepper'
import { DATA_STEP, MEETING_WIZARD_STEPS } from './meetingSteps'

const stubCompactScreen = () =>
  vi.stubGlobal('matchMedia', (query) => ({
    matches: true,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

describe('MeetingStepper', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('shows every step label on wide screens', () => {
    render(<MeetingStepper activeStep={DATA_STEP} steps={MEETING_WIZARD_STEPS} />)

    MEETING_WIZARD_STEPS.forEach((label) => expect(screen.getByText(label)).toBeTruthy())
  })

  it('shows only the current step and its position on small screens', () => {
    stubCompactScreen()
    render(<MeetingStepper activeStep={DATA_STEP} steps={MEETING_WIZARD_STEPS} />)

    expect(screen.getByText('Paso 2 de 5:', { exact: false })).toBeTruthy()
    expect(screen.getByText('Datos de la junta')).toBeTruthy()
    expect(screen.queryByText('Documentos')).toBeNull()
  })
})
