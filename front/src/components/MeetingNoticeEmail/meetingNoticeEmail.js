const SUBJECT_PREFIX = 'Convocatoria'

const buildDefaultTexts = (meeting) => ({
  subject: `${SUBJECT_PREFIX}: ${meeting.title}`,
  body: meeting.announcement,
})

export const buildDefaultNoticeEmail = (meeting) => ({ shouldSend: true, ...buildDefaultTexts(meeting) })

export const resetNoticeEmailTexts = (noticeEmail, meeting) => ({ ...noticeEmail, ...buildDefaultTexts(meeting) })

export const isNoticeEmailComplete = (noticeEmail) =>
  !noticeEmail.shouldSend || Boolean(noticeEmail.subject.trim() && noticeEmail.body.trim())

export const buildNoticeData = (noticeEmail) =>
  noticeEmail?.shouldSend ? { subject: noticeEmail.subject.trim(), body: noticeEmail.body.trim() } : null

export const haveNoticeTextsChanged = (meeting, savedMeeting) =>
  meeting.title !== savedMeeting.title || meeting.announcement !== savedMeeting.announcement
