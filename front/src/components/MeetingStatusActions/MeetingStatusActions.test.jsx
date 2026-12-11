import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import MeetingStatusActions from './MeetingStatusActions'
import { fetchMeeting, fetchNoticeRecipientsCount, updateMeetingStatus } from '../../services/meetingService'
import { fetchReceivedRepresentationForms } from '../../services/representationFormService'

vi.mock('../../services/representationFormService', () => ({ fetchReceivedRepresentationForms: vi.fn() }))
vi.mock('../../services/meetingService', () => ({
  updateMeetingStatus: vi.fn(),
  fetchMeeting: vi.fn(),
  fetchNoticeRecipientsCount: vi.fn(),
}))

const ANOTHER_CURRENT_MEETING_MESSAGE = 'Ya hay otra junta vigente publicada'
const TITLE = 'Junta General Ordinaria 2027'
const ANNOUNCEMENT = 'Estimado socio: le convocamos a la junta.'
const DEFAULT_NOTICE = { subject: `Convocatoria: ${TITLE}`, body: ANNOUNCEMENT }
const SEND_LABEL = 'Enviar el correo de convocatoria a los accionistas al publicar'

const buildMeeting = ({ status = 'draft' } = {}) => ({ id: 4, title: TITLE, status })

const renderActions = (meeting, props = {}) => {
  const onMeetingChange = vi.fn()
  render(<MeetingStatusActions meeting={meeting} onMeetingChange={onMeetingChange} {...props} />)
  return { onMeetingChange }
}

const openDialog = (buttonName) => {
  fireEvent.click(screen.getByRole('button', { name: buttonName }))
  return screen.getByRole('dialog')
}

const openPublishDialog = async (buttonName = 'Publicar') => {
  const dialog = openDialog(buttonName)
  await within(dialog).findByLabelText('Asunto')
  return dialog
}

const confirmPublish = (dialog) => fireEvent.click(within(dialog).getByRole('button', { name: 'Publicar' }))

describe('MeetingStatusActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchMeeting.mockResolvedValue({ ...buildMeeting(), announcement: ANNOUNCEMENT })
    fetchNoticeRecipientsCount.mockResolvedValue(3)
    fetchReceivedRepresentationForms.mockResolvedValue([])
  })

  afterEach(cleanup)

  it('publishes a draft meeting and sends the notice email after confirming', async () => {
    const publishedMeeting = buildMeeting({ status: 'published' })
    updateMeetingStatus.mockResolvedValue(publishedMeeting)
    const { onMeetingChange } = renderActions(buildMeeting())

    const dialog = await openPublishDialog()
    expect(within(dialog).getByText('¿Publicar la junta?')).toBeTruthy()
    expect(await within(dialog).findByText('Destinatarios: todos los accionistas (3)')).toBeTruthy()
    expect(within(dialog).getByLabelText('Texto del correo').value).toBe(ANNOUNCEMENT)
    confirmPublish(dialog)

    await vi.waitFor(() => expect(onMeetingChange).toHaveBeenCalledWith(publishedMeeting))
    expect(updateMeetingStatus).toHaveBeenCalledWith(4, 'published', DEFAULT_NOTICE)
    expect(fetchMeeting).toHaveBeenCalledWith(4)
  })

  it('sends the edited notice email', async () => {
    updateMeetingStatus.mockResolvedValue(buildMeeting({ status: 'published' }))
    renderActions(buildMeeting())

    const dialog = await openPublishDialog()
    fireEvent.change(within(dialog).getByLabelText('Asunto'), { target: { value: 'Convocatoria corregida' } })
    confirmPublish(dialog)

    await vi.waitFor(() =>
      expect(updateMeetingStatus).toHaveBeenCalledWith(4, 'published', { ...DEFAULT_NOTICE, subject: 'Convocatoria corregida' }),
    )
  })

  it('publishes without the notice email when the box is unchecked', async () => {
    updateMeetingStatus.mockResolvedValue(buildMeeting({ status: 'published' }))
    renderActions(buildMeeting())

    const dialog = await openPublishDialog()
    fireEvent.click(within(dialog).getByLabelText(SEND_LABEL))
    expect(within(dialog).queryByLabelText('Asunto')).toBeNull()
    confirmPublish(dialog)

    await vi.waitFor(() => expect(updateMeetingStatus).toHaveBeenCalledWith(4, 'published', null))
  })

  it('does not publish while the notice email has no subject', async () => {
    renderActions(buildMeeting())

    const dialog = await openPublishDialog()
    fireEvent.change(within(dialog).getByLabelText('Asunto'), { target: { value: ' ' } })

    expect(within(dialog).getByRole('button', { name: 'Publicar' }).disabled).toBe(true)
    expect(within(dialog).getByText('Escriba el asunto del correo')).toBeTruthy()
  })

  it('uses the texts of the meeting it receives without loading it again', async () => {
    renderActions({ ...buildMeeting(), announcement: ANNOUNCEMENT })

    const dialog = await openPublishDialog()

    expect(within(dialog).getByLabelText('Texto del correo').value).toBe(ANNOUNCEMENT)
    expect(fetchMeeting).not.toHaveBeenCalled()
  })

  it('does not publish when the confirmation is cancelled', async () => {
    renderActions(buildMeeting())

    const dialog = await openPublishDialog()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))

    expect(updateMeetingStatus).not.toHaveBeenCalled()
  })

  it('unpublishes the current meeting after confirming without any notice email', async () => {
    updateMeetingStatus.mockResolvedValue(buildMeeting())
    renderActions(buildMeeting({ status: 'published' }))

    const dialog = openDialog('Despublicar')
    expect(within(dialog).getByText('¿Despublicar la junta?')).toBeTruthy()
    expect(within(dialog).queryByLabelText(SEND_LABEL)).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Despublicar' }))

    await vi.waitFor(() => expect(updateMeetingStatus).toHaveBeenCalledWith(4, 'draft', null))
  })

  it('warns that the received representation forms are kept when unpublishing', async () => {
    fetchReceivedRepresentationForms.mockResolvedValue([{ id: 1 }, { id: 2 }])
    renderActions(buildMeeting({ status: 'published' }))

    const dialog = openDialog('Despublicar')

    expect(
      await within(dialog).findByText('Esta junta ya tiene 2 boletines de representación recibidos. Se conservarán.'),
    ).toBeTruthy()
    expect(fetchReceivedRepresentationForms).toHaveBeenCalledWith(4)
  })

  it('shows the error message when the status cannot be changed', async () => {
    updateMeetingStatus.mockRejectedValue(new Error(ANOTHER_CURRENT_MEETING_MESSAGE))
    const { onMeetingChange } = renderActions(buildMeeting())

    confirmPublish(await openPublishDialog())

    expect(await screen.findByText(ANOTHER_CURRENT_MEETING_MESSAGE)).toBeTruthy()
    expect(onMeetingChange).not.toHaveBeenCalled()
  })

  it('reports the error when the meeting cannot be loaded for the notice email', async () => {
    fetchMeeting.mockRejectedValue(new Error('No se ha podido cargar la junta. Inténtelo de nuevo más tarde.'))
    renderActions(buildMeeting())

    openDialog('Publicar')

    expect(await screen.findByText('No se ha podido cargar la junta. Inténtelo de nuevo más tarde.')).toBeTruthy()
  })

  it('uses the phase of the meeting when it has no status', () => {
    renderActions({ id: 4, title: TITLE, phase: 'current' })

    expect(screen.getByRole('button', { name: 'Despublicar' })).toBeTruthy()
  })

  it('shows an icon button and reports the error when it is compact', async () => {
    updateMeetingStatus.mockRejectedValue(new Error(ANOTHER_CURRENT_MEETING_MESSAGE))
    const onError = vi.fn()
    renderActions(buildMeeting(), { onError, isCompact: true })

    confirmPublish(await openPublishDialog(`Publicar ${TITLE}`))

    await vi.waitFor(() => expect(onError).toHaveBeenCalledWith(ANOTHER_CURRENT_MEETING_MESSAGE))
    expect(screen.queryByText(ANOTHER_CURRENT_MEETING_MESSAGE)).toBeNull()
  })
})
