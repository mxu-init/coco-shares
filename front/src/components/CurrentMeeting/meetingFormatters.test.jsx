import { describe, expect, it } from 'vitest'
import { findNextCall, formatCallDay, formatCallTime, getCallDateParts, getDaysUntil } from './meetingFormatters'

const calls = [
  { call_number: 1, starts_at: '2026-12-15T09:00:00Z' },
  { call_number: 2, starts_at: '2026-12-16T09:00:00Z' },
]

describe('meetingFormatters', () => {
  it('counts the days until a date by Madrid calendar days', () => {
    expect(getDaysUntil('2026-12-15T09:00:00Z', new Date('2026-11-20T10:00:00Z'))).toBe(25)
    expect(getDaysUntil('2026-12-15T09:00:00Z', new Date('2026-12-14T23:30:00Z'))).toBe(0)
  })

  it('picks the first call that has not passed yet', () => {
    expect(findNextCall(calls, new Date('2026-12-01T10:00:00Z')).call_number).toBe(1)
    expect(findNextCall(calls, new Date('2026-12-16T08:00:00Z')).call_number).toBe(2)
  })

  it('keeps the last call when all of them have passed', () => {
    expect(findNextCall(calls, new Date('2026-12-20T10:00:00Z')).call_number).toBe(2)
  })

  it('formats the day and the time of a call in Madrid time', () => {
    expect(formatCallDay('2026-12-15T09:00:00Z')).toBe('Martes, 15 de diciembre de 2026')
    expect(formatCallTime('2026-12-15T09:00:00Z')).toBe('10:00 h')
  })

  it('splits the date of a call into month, day and weekday', () => {
    expect(getCallDateParts('2026-12-15T09:00:00Z')).toEqual({ month: 'dic', day: '15', weekday: 'mar' })
  })
})
