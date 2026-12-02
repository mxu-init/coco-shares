export const MEETINGS_PATH = '/meetings'

export const MEETING_HISTORY_PATH = `${MEETINGS_PATH}/history`

export const getMeetingPath = (meetingId) => `${MEETINGS_PATH}/${meetingId}`

export const MEETING_PHASES = {
  DRAFT: 'draft',
  CURRENT: 'current',
  HISTORIC: 'historic',
}

export const HISTORIC_PHASE = MEETING_PHASES.HISTORIC
