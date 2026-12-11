import { MEETINGS_MANAGEMENT_PATH } from '../management/managementSections'

export const MEETINGS_PATH = '/meetings'

export const MEETING_HISTORY_PATH = `${MEETINGS_PATH}/history`

export const MEETING_DETAIL_PATH = `${MEETINGS_PATH}/:meetingId`

export const getMeetingPath = (meetingId) => `${MEETINGS_PATH}/${meetingId}`

export const MEETING_BACK_LINKS = {
  HISTORY: { path: MEETING_HISTORY_PATH, label: 'Volver al histórico' },
  MANAGEMENT: { path: MEETINGS_MANAGEMENT_PATH, label: 'Volver a gestión de juntas' },
}

export const buildMeetingLinkState = (backLink) => ({ backLink })

export const getMeetingBackLink = (locationState) => locationState?.backLink ?? MEETING_BACK_LINKS.HISTORY

export const NEW_MEETING_PATH =`${MEETINGS_MANAGEMENT_PATH}/new`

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

export const MEETING_SAVED_MESSAGE = 'Los cambios de la junta se han guardado'

export const MEETING_STATUS_CHANGED_MESSAGES = {
  [MEETING_STATUS.DRAFT]: 'La junta se ha despublicado',
  [MEETING_STATUS.PUBLISHED]: 'La junta se ha publicado',
}

export const getMeetingStatus = (meeting) =>
  meeting.status ?? (meeting.phase === MEETING_PHASES.DRAFT ? MEETING_STATUS.DRAFT : MEETING_STATUS.PUBLISHED)
