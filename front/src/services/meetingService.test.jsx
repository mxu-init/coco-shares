import { beforeEach, describe, expect, it, vi } from 'vitest'
import { updateMeetingStatus } from './meetingService'

const { patchMock } = vi.hoisted(() => ({ patchMock: vi.fn() }))

vi.mock('./api', () => ({ default: { patch: patchMock } }))

const ANOTHER_CURRENT_MEETING_MESSAGE = 'Ya hay otra junta vigente publicada'
const UPDATE_MEETING_STATUS_ERROR = 'No se ha podido cambiar el estado de la junta. Inténtelo de nuevo más tarde.'

const buildHttpError = (status, detail) => ({ response: { status, data: { detail } } })

describe('meetingService', () => {
  beforeEach(() => {
    patchMock.mockReset()
  })

  it('sends the new status of the meeting and returns the updated meeting', async () => {
    patchMock.mockResolvedValue({ data: { id: 4, status: 'published' } })

    const updatedMeeting = await updateMeetingStatus(4, 'published')

    expect(patchMock).toHaveBeenCalledWith('/meetings/4/status', { status: 'published' })
    expect(updatedMeeting).toEqual({ id: 4, status: 'published' })
  })

  it('shows the message of the server when the change is not allowed', async () => {
    patchMock.mockRejectedValue(buildHttpError(409, ANOTHER_CURRENT_MEETING_MESSAGE))

    await expect(updateMeetingStatus(4, 'published')).rejects.toThrow(ANOTHER_CURRENT_MEETING_MESSAGE)
  })

  it('shows a generic message when the server fails', async () => {
    patchMock.mockRejectedValue(buildHttpError(500, 'Traceback interno'))

    await expect(updateMeetingStatus(4, 'published')).rejects.toThrow(UPDATE_MEETING_STATUS_ERROR)
  })
})
