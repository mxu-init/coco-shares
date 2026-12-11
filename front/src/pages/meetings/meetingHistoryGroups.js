import { getMadridYear } from '../../components/CurrentMeeting/meetingFormatters'

export const groupMeetingsByYear = (meetings) => {
  const groups = []
  meetings.forEach((meeting) => {
    const year = getMadridYear(meeting.last_call_at)
    const lastGroup = groups.at(-1)
    if (lastGroup?.year === year) {
      lastGroup.meetings.push(meeting)
    } else {
      groups.push({ year, meetings: [meeting] })
    }
  })
  return groups
}
