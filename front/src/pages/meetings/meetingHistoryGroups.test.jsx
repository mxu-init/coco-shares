import { describe, expect, it } from 'vitest'
import { groupMeetingsByYear } from './meetingHistoryGroups'

describe('groupMeetingsByYear', () => {
  it('groups consecutive meetings by the Madrid year of their last call', () => {
    const meetings = [
      { id: 3, last_call_at: '2026-05-19T08:00:00Z' },
      { id: 2, last_call_at: '2026-01-01T00:30:00+01:00' },
      { id: 1, last_call_at: '2025-12-31T23:30:00Z' },
    ]

    expect(groupMeetingsByYear(meetings)).toEqual([
      { year: '2026', meetings: [meetings[0], meetings[1], meetings[2]] },
    ])
  })

  it('starts a new group when the year changes', () => {
    const meetings = [
      { id: 2, last_call_at: '2026-03-11T09:00:00Z' },
      { id: 1, last_call_at: '2025-06-27T08:00:00Z' },
    ]

    expect(groupMeetingsByYear(meetings).map((group) => group.year)).toEqual(['2026', '2025'])
  })

  it('returns no groups when there are no meetings', () => {
    expect(groupMeetingsByYear([])).toEqual([])
  })
})
