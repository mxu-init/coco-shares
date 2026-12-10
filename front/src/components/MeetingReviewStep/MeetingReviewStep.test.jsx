import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MeetingReviewStep from './MeetingReviewStep'
import { updateMeetingStatus } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ updateMeetingStatus: vi.fn() }))
vi.mock('../MeetingAnnouncement/MeetingAnnouncement', () => ({
  default: ({ meeting }) => <p>{`Anuncio público de ${meeting.title}`}</p>,
}))
vi.mock('../MeetingOverview/MeetingOverview', () => ({
  default: ({ meeting, phase, currentUser }) => (
    <p>{`Zona privada de ${meeting.title} (${phase}, ${currentUser.role})`}</p>
  ),
}))

const DRAFT_MEETING = { id: 8, title: 'Junta nueva', status: 'draft', calls: [], documents: [] }

const renderStep = (props) =>
  render(
    <MeetingReviewStep meeting={DRAFT_MEETING} onBack={vi.fn()} onFinish={vi.fn()} onPublished={vi.fn()} {...props} />,
  )

describe('MeetingReviewStep', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('previews the public announcement by default', () => {
    renderStep()

    expect(screen.getByText('Anuncio público de Junta nueva')).toBeTruthy()
    expect(screen.getByText('Así lo verá: un visitante sin iniciar sesión')).toBeTruthy()
  })

  it('previews the current meeting as a shareholder sees it', () => {
    renderStep()

    fireEvent.click(screen.getByRole('button', { name: 'Usuario privado' }))

    expect(screen.getByText('Zona privada de Junta nueva (current, user)')).toBeTruthy()
    expect(screen.getByText('Así lo verá: un accionista con sesión iniciada')).toBeTruthy()
  })

  it('publishes a draft and reports the published meeting', async () => {
    const publishedMeeting = { ...DRAFT_MEETING, status: 'published' }
    updateMeetingStatus.mockResolvedValue(publishedMeeting)
    const onPublished = vi.fn()
    renderStep({ onPublished })

    expect(screen.getByText('Antes de publicar')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Publicar junta' }))

    await vi.waitFor(() => expect(onPublished).toHaveBeenCalledWith(publishedMeeting))
    expect(updateMeetingStatus).toHaveBeenCalledWith(8, 'published', null)
  })

  it('sends the notice email when publishing with it', async () => {
    updateMeetingStatus.mockResolvedValue({ ...DRAFT_MEETING, status: 'published' })
    renderStep({ noticeEmail: { shouldSend: true, subject: ' Convocatoria ', body: 'Texto del correo' } })

    expect(screen.getByText(/se enviará el correo de convocatoria a todos los accionistas/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Publicar junta' }))

    await vi.waitFor(() =>
      expect(updateMeetingStatus).toHaveBeenCalledWith(8, 'published', { subject: 'Convocatoria', body: 'Texto del correo' }),
    )
  })

  it('says that the notice email will not be sent when it is unchecked', () => {
    renderStep({ noticeEmail: { shouldSend: false, subject: 'Convocatoria', body: 'Texto' } })

    expect(screen.getByText(/No se enviará el correo de convocatoria/)).toBeTruthy()
  })

  it('shows the error when the meeting cannot be published', async () => {
    updateMeetingStatus.mockRejectedValue(new Error('No se ha podido publicar la junta.'))
    renderStep()

    fireEvent.click(screen.getByRole('button', { name: 'Publicar junta' }))

    expect(await screen.findByText('No se ha podido publicar la junta.')).toBeTruthy()
  })

  it('keeps the draft without publishing it', () => {
    const onFinish = vi.fn()
    renderStep({ onFinish })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar borrador' }))

    expect(onFinish).toHaveBeenCalledWith(DRAFT_MEETING)
    expect(updateMeetingStatus).not.toHaveBeenCalled()
  })

  it('only lets a published meeting finish', () => {
    renderStep({ meeting: { ...DRAFT_MEETING, status: undefined, phase: 'current' } })

    expect(screen.getByRole('button', { name: 'Finalizar' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Publicar junta' })).toBeNull()
    expect(screen.queryByText('Antes de publicar')).toBeNull()
  })
})
