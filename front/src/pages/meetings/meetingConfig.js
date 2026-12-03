import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'

export const MEETINGS_PATH = '/meetings'

export const MEETING_HISTORY_PATH = `${MEETINGS_PATH}/history`

export const getMeetingPath = (meetingId) => `${MEETINGS_PATH}/${meetingId}`

export const NEW_MEETING_PATH = `${MEETINGS_MANAGEMENT_PATH}/new`

export const EDIT_MEETING_PATH = `${MEETINGS_MANAGEMENT_PATH}/:meetingId/edit`

export const getEditMeetingPath = (meetingId) => `${MEETINGS_MANAGEMENT_PATH}/${meetingId}/edit`

export const MEETING_PAGE_SX = { width: '100%', maxWidth: 'md' }

export const MEETING_PHASES = {
  DRAFT: 'draft',
  CURRENT: 'current',
  HISTORIC: 'historic',
}

export const HISTORIC_PHASE = MEETING_PHASES.HISTORIC

export const MEETING_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
}
