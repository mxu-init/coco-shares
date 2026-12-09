import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  deleteMeeting,
  fetchNoActiveMeetingText,
  fetchPublicMeeting,
  updateMeeting,
  updateMeetingStatus,
} from './meetingService'

const { getMock, patchMock, deleteMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  patchMock: vi.fn(),
  deleteMock: vi.fn(),
}))

vi.mock('./api', () => ({ default: { get: getMock, patch: patchMock, delete: deleteMock } }))

const ANOTHER_CURRENT_MEETING_MESSAGE = 'Ya hay otra junta vigente publicada'
const UPDATE_MEETING_STATUS_ERROR = 'No se ha podido cambiar el estado de la junta. Inténtelo de nuevo más tarde.'
const HISTORIC_MEETING_MESSAGE = 'No se puede editar una junta histórica'
const UPDATE_MEETING_ERROR = 'No se ha podido guardar la junta. Inténtelo de nuevo más tarde.'
const NOT_DELETABLE_MESSAGE = 'Solo se pueden borrar juntas en borrador'
const DELETE_MEETING_ERROR = 'No se ha podido borrar la junta. Inténtelo de nuevo más tarde.'
const NO_ACTIVE_MEETING_BODY = 'A la fecha de hoy no hay ninguna junta convocada'
const FETCH_NO_ACTIVE_MEETING_TEXT_ERROR = 'No se ha podido cargar el anuncio. Inténtelo de nuevo más tarde.'

const buildHttpError = (status, detail) => ({ response: { status, data: { detail } } })

describe('meetingService', () => {
  beforeEach(() => {
    getMock.mockReset()
    patchMock.mockReset()
    deleteMock.mockReset()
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

  it('sends the changes of the meeting and returns the updated meeting', async () => {
    patchMock.mockResolvedValue({ data: { id: 4, title: 'Junta nueva' } })

    const updatedMeeting = await updateMeeting(4, { title: 'Junta nueva' })

    expect(patchMock).toHaveBeenCalledWith('/meetings/4', { title: 'Junta nueva' })
    expect(updatedMeeting).toEqual({ id: 4, title: 'Junta nueva' })
  })

  it('shows the message of the server when the meeting cannot be edited', async () => {
    patchMock.mockRejectedValue(buildHttpError(409, HISTORIC_MEETING_MESSAGE))

    await expect(updateMeeting(4, { title: 'Junta nueva' })).rejects.toThrow(HISTORIC_MEETING_MESSAGE)
  })

  it('shows a generic message when the server fails while saving', async () => {
    patchMock.mockRejectedValue(buildHttpError(500, 'Traceback interno'))

    await expect(updateMeeting(4, { title: 'Junta nueva' })).rejects.toThrow(UPDATE_MEETING_ERROR)
  })

  it('deletes the meeting', async () => {
    deleteMock.mockResolvedValue({ status: 204 })

    await deleteMeeting(4)

    expect(deleteMock).toHaveBeenCalledWith('/meetings/4')
  })

  it('shows the message of the server when the meeting cannot be deleted', async () => {
    deleteMock.mockRejectedValue(buildHttpError(409, NOT_DELETABLE_MESSAGE))

    await expect(deleteMeeting(4)).rejects.toThrow(NOT_DELETABLE_MESSAGE)
  })

  it('shows a generic message when the server fails while deleting', async () => {
    deleteMock.mockRejectedValue(buildHttpError(500, 'Traceback interno'))

    await expect(deleteMeeting(4)).rejects.toThrow(DELETE_MEETING_ERROR)
  })

  it('requests the public meeting without a session', async () => {
    getMock.mockResolvedValue({ data: { title: 'Junta General Ordinaria' } })

    const result = await fetchPublicMeeting()

    expect(getMock).toHaveBeenCalledWith('/public/meeting')
    expect(result).toEqual({ meeting: { title: 'Junta General Ordinaria' }, noMeetingMessage: null })
  })

  it('returns no public meeting with the message of the server when there is no current meeting', async () => {
    getMock.mockRejectedValue(buildHttpError(404, NO_ACTIVE_MEETING_BODY))

    expect(await fetchPublicMeeting()).toEqual({ meeting: null, noMeetingMessage: NO_ACTIVE_MEETING_BODY })
  })

  it('requests the informative text for when there is no meeting', async () => {
    const noMeetingText = { title: 'No hay ninguna junta convocada', body: NO_ACTIVE_MEETING_BODY }
    getMock.mockResolvedValue({ data: noMeetingText })

    expect(await fetchNoActiveMeetingText()).toEqual(noMeetingText)
    expect(getMock).toHaveBeenCalledWith('/public/no-active-meeting')
  })

  it('shows a generic message when the informative text cannot be loaded', async () => {
    getMock.mockRejectedValue(buildHttpError(500, 'Traceback interno'))

    await expect(fetchNoActiveMeetingText()).rejects.toThrow(FETCH_NO_ACTIVE_MEETING_TEXT_ERROR)
  })
})
