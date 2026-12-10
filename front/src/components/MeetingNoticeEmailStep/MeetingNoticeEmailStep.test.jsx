import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import MeetingNoticeEmailStep from './MeetingNoticeEmailStep'
import { fetchNoticeRecipientsCount } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchNoticeRecipientsCount: vi.fn() }))

const DRAFT_MEETING = { id: 8, title: 'Junta nueva', announcement: 'Anuncio de la junta', status: 'draft' }
const NOTICE_EMAIL = { shouldSend: true, subject: 'Asunto cambiado', body: 'Texto cambiado' }

const renderStep = (props = {}) => {
  const handlers = { onNoticeEmailChange: vi.fn(), onBack: vi.fn(), onNext: vi.fn() }
  render(<MeetingNoticeEmailStep meeting={DRAFT_MEETING} noticeEmail={NOTICE_EMAIL} {...handlers} {...props} />)
  return handlers
}

describe('MeetingNoticeEmailStep', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchNoticeRecipientsCount.mockResolvedValue(4)
  })

  afterEach(cleanup)

  it('shows the notice email with its recipients', async () => {
    renderStep()

    expect(screen.getByRole('heading', { name: 'Correo de convocatoria' })).toBeTruthy()
    expect(await screen.findByText('Destinatarios: todos los accionistas (4)')).toBeTruthy()
    expect(screen.getByLabelText('Asunto').value).toBe('Asunto cambiado')
    expect(screen.getByText('Si ya lo envió en una publicación anterior, los accionistas lo recibirán de nuevo.')).toBeTruthy()
  })

  it('restores the base texts from the meeting', async () => {
    const { onNoticeEmailChange } = renderStep()
    await screen.findByText('Destinatarios: todos los accionistas (4)')

    fireEvent.click(screen.getByRole('button', { name: 'Restablecer texto base' }))

    expect(onNoticeEmailChange).toHaveBeenCalledWith({
      shouldSend: true,
      subject: 'Convocatoria: Junta nueva',
      body: 'Anuncio de la junta',
    })
  })

  it('does not continue while the notice email has no text', async () => {
    renderStep({ noticeEmail: { ...NOTICE_EMAIL, body: ' ' } })
    await screen.findByText('Destinatarios: todos los accionistas (4)')

    expect(screen.getByRole('button', { name: 'Siguiente' }).disabled).toBe(true)
    expect(screen.getByText('Escriba el texto del correo')).toBeTruthy()
  })

  it('continues without texts when the email will not be sent', async () => {
    const { onNext } = renderStep({ noticeEmail: { ...NOTICE_EMAIL, shouldSend: false, body: '' } })
    await vi.waitFor(() => expect(fetchNoticeRecipientsCount).toHaveBeenCalled())

    expect(screen.queryByLabelText('Texto del correo')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(onNext).toHaveBeenCalled()
  })

  it('explains that a published meeting does not send the email again', () => {
    renderStep({ meeting: { ...DRAFT_MEETING, status: 'published' } })

    expect(screen.getByText('Esta junta ya está publicada. El correo de convocatoria solo se envía al publicarla.')).toBeTruthy()
    expect(screen.queryByLabelText('Asunto')).toBeNull()
  })
})
