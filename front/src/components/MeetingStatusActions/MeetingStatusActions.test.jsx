import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import MeetingStatusActions from './MeetingStatusActions'
import { updateMeetingStatus } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ updateMeetingStatus: vi.fn() }))

const DAY_MS = 24 * 60 * 60 * 1000
const ANOTHER_CURRENT_MEETING_MESSAGE = 'Ya hay otra junta vigente publicada'

const buildMeeting = ({ status = 'draft', daysToFirstCall = 30 } = {}) => ({
  id: 4,
  title: 'Junta General Ordinaria 2027',
  status,
  calls: [{ call_number: 1, starts_at: new Date(Date.now() + daysToFirstCall * DAY_MS).toISOString() }],
})

const renderActions = (meeting) => {
  const onMeetingChange = vi.fn()
  render(<MeetingStatusActions meeting={meeting} onMeetingChange={onMeetingChange} />)
  return { onMeetingChange }
}

const openDialog = (buttonName) => {
  fireEvent.click(screen.getByRole('button', { name: buttonName }))
  return screen.getByRole('dialog')
}

describe('MeetingStatusActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('publishes a draft meeting after confirming', async () => {
    const publishedMeeting = buildMeeting({ status: 'published' })
    updateMeetingStatus.mockResolvedValue(publishedMeeting)
    const { onMeetingChange } = renderActions(buildMeeting())

    const dialog = openDialog('Publicar')
    expect(within(dialog).getByText('¿Publicar la junta?')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }))

    await vi.waitFor(() => expect(onMeetingChange).toHaveBeenCalledWith(publishedMeeting))
    expect(updateMeetingStatus).toHaveBeenCalledWith(4, 'published')
  })

  it('does not publish when the confirmation is cancelled', () => {
    renderActions(buildMeeting())

    const dialog = openDialog('Publicar')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(updateMeetingStatus).not.toHaveBeenCalled()
  })

  it('unpublishes the current meeting after confirming', async () => {
    updateMeetingStatus.mockResolvedValue(buildMeeting())
    renderActions(buildMeeting({ status: 'published' }))

    const dialog = openDialog('Despublicar')
    expect(within(dialog).getByText('¿Despublicar la junta?')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Despublicar' }))

    await vi.waitFor(() => expect(updateMeetingStatus).toHaveBeenCalledWith(4, 'draft'))
  })

  it('shows no action for a meeting that has already been held', () => {
    renderActions(buildMeeting({ status: 'published', daysToFirstCall: -10 }))

    expect(screen.queryByRole('button')).toBeNull()
  })

  it('shows the error message when the status cannot be changed', async () => {
    updateMeetingStatus.mockRejectedValue(new Error(ANOTHER_CURRENT_MEETING_MESSAGE))
    const { onMeetingChange } = renderActions(buildMeeting())

    const dialog = openDialog('Publicar')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }))

    expect(await screen.findByText(ANOTHER_CURRENT_MEETING_MESSAGE)).toBeTruthy()
    expect(onMeetingChange).not.toHaveBeenCalled()
  })
})
