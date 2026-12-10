import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import ReceivedFormsWarning from './ReceivedFormsWarning'
import { RECEIVED_FORMS_ACTIONS } from './receivedFormsWarningTexts'
import { fetchReceivedRepresentationForms } from '../../services/representationFormService'

vi.mock('../../services/representationFormService', () => ({ fetchReceivedRepresentationForms: vi.fn() }))

const MEETING_ID = 7
const buildForms = (count) => Array.from({ length: count }, (_, index) => ({ id: index + 1 }))

describe('ReceivedFormsWarning', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('warns that the received forms are kept when unpublishing', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue(buildForms(2))
    render(<ReceivedFormsWarning meetingId={MEETING_ID} action={RECEIVED_FORMS_ACTIONS.UNPUBLISH} />)

    expect(
      await screen.findByText('Esta junta ya tiene 2 boletines de representación recibidos. Se conservarán.'),
    ).toBeTruthy()
    expect(fetchReceivedRepresentationForms).toHaveBeenCalledWith(MEETING_ID)
  })

  it('warns that the record of a single received form is deleted with the meeting', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue(buildForms(1))
    render(<ReceivedFormsWarning meetingId={MEETING_ID} action={RECEIVED_FORMS_ACTIONS.DELETE} />)

    expect(
      await screen.findByText('Se borrará también el registro de 1 boletín de representación recibido.'),
    ).toBeTruthy()
  })

  it('shows nothing when the meeting has no received forms', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue([])
    const { container } = render(<ReceivedFormsWarning meetingId={MEETING_ID} action={RECEIVED_FORMS_ACTIONS.DELETE} />)

    await vi.waitFor(() => expect(fetchReceivedRepresentationForms).toHaveBeenCalled())
    expect(container.textContent).toBe('')
  })

  it('shows nothing when the received forms cannot be loaded', async () => {
    fetchReceivedRepresentationForms.mockRejectedValue(new Error('No se ha podido cargar'))
    const { container } = render(<ReceivedFormsWarning meetingId={MEETING_ID} action={RECEIVED_FORMS_ACTIONS.UNPUBLISH} />)

    await vi.waitFor(() => expect(fetchReceivedRepresentationForms).toHaveBeenCalled())
    expect(container.textContent).toBe('')
  })
})
