export const MEETING_STATUS = { DRAFT: 'draft', PUBLISHED: 'published' }
export const MEETING_PHASE = { DRAFT: 'draft', CURRENT: 'current', HISTORIC: 'historic' }

const getLastCallTime = (meeting) => Math.max(...meeting.calls.map((call) => new Date(call.starts_at).getTime()))

export const getMeetingPhase = (meeting, now = Date.now()) => {
  if (meeting.status === MEETING_STATUS.DRAFT) return MEETING_PHASE.DRAFT
  return getLastCallTime(meeting) >= now ? MEETING_PHASE.CURRENT : MEETING_PHASE.HISTORIC
}

export const MEETING_PHASE_CHIPS = {
  [MEETING_PHASE.DRAFT]: { label: 'Borrador', color: 'default' },
  [MEETING_PHASE.CURRENT]: { label: 'Publicada', color: 'success' },
  [MEETING_PHASE.HISTORIC]: { label: 'Celebrada', color: 'primary' },
}
