import { describe, expect, it } from 'vitest'
import { buildStatusChangeFeedback } from './meetingStatusFeedback'

const publishedMeeting = (noticeDelivery) => ({ status: 'published', notice_delivery: noticeDelivery })

describe('buildStatusChangeFeedback', () => {
  it('reports the status change when no notice email was sent', () => {
    expect(buildStatusChangeFeedback({ status: 'draft' })).toEqual({
      severity: 'success',
      message: 'La junta se ha despublicado',
    })
  })

  it('reports how many shareholders received the notice email', () => {
    expect(buildStatusChangeFeedback(publishedMeeting({ recipient_count: 3, failed_recipients: [] }))).toEqual({
      severity: 'success',
      message: 'La junta se ha publicado. Se ha enviado el correo de convocatoria a 3 accionistas.',
    })
  })

  it('uses the singular for one shareholder', () => {
    expect(buildStatusChangeFeedback(publishedMeeting({ recipient_count: 1, failed_recipients: [] })).message).toBe(
      'La junta se ha publicado. Se ha enviado el correo de convocatoria a 1 accionista.',
    )
  })

  it('says when there was nobody to email', () => {
    expect(buildStatusChangeFeedback(publishedMeeting({ recipient_count: 0, failed_recipients: [] })).message).toBe(
      'La junta se ha publicado. No había accionistas a los que enviar el correo de convocatoria.',
    )
  })

  it('warns about the shareholders who did not receive the notice email', () => {
    expect(
      buildStatusChangeFeedback(
        publishedMeeting({ recipient_count: 3, failed_recipients: ['ana@example.com', 'luis@example.com'] }),
      ),
    ).toEqual({
      severity: 'warning',
      message:
        'La junta se ha publicado, pero el correo de convocatoria no se ha podido enviar a 2 de 3 accionistas: ana@example.com, luis@example.com.',
    })
  })
})
