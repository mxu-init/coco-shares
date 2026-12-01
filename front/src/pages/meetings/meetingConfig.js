export const MEETINGS_PATH = '/meetings'

export const MEETING_HISTORY_PATH = `${MEETINGS_PATH}/history`

export const getMeetingPath = (meetingId) => `${MEETINGS_PATH}/${meetingId}`
