export const MEETINGS_PATH = '/meetings'

export const MEETING_HISTORY_PATH = `${MEETINGS_PATH}/history`

export const MEETINGS_MANAGEMENT_PATH = '/management/meetings'

export const getMeetingPath = (meetingId) => `${MEETINGS_PATH}/${meetingId}`

export const MEETING_PHASES = {
  DRAFT: 'draft',
  CURRENT: 'current',
  HISTORIC: 'historic',
}

export const HISTORIC_PHASE = MEETING_PHASES.HISTORIC

export const ALL_PHASES = 'all'

export const MEETING_PHASE_LABELS = {
  [ALL_PHASES]: 'Todas',
  [MEETING_PHASES.DRAFT]: 'Borradores',
  [MEETING_PHASES.CURRENT]: 'Vigente',
  [MEETING_PHASES.HISTORIC]: 'Histórico',
}