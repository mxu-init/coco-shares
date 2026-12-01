import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MeetingsManagement from './MeetingsManagement'
import { NEW_MEETING_PATH } from './meetingConfig'
import { fetchMeetings, updateMeetingStatus } from '../../services/meetingService'

vi.mock('../../services/meetingService', () => ({ fetchMeetings: vi.fn(), updateMeetingStatus: vi.fn() }))

const DAY_MS = 24 * 60 * 60 * 1000
const FETCH_ERROR = 'No se han podido cargar las juntas. Inténtelo de nuevo más tarde.'

const buildMeeting = (id, title, { status = 'draft', daysToFirstCall = 30 } = {}) => ({
  id,
  title,
  status,
  calls: [{ call_number: 1, starts_at: new Date(Date.now() + daysToFirstCall * DAY_MS).toISOString() }],
})

const DRAFT_MEETING = buildMeeting(1, 'Junta General Extraordinaria 2027')
const CURRENT_MEETING = buildMeeting(2, 'Junta General Ordinaria 2027', { status: 'published' })
const HELD_MEETING = buildMeeting(3, 'Junta General Ordinaria 2026', { status: 'published', daysToFirstCall: -100 })

const renderPage = () =>
  render(
    <MemoryRouter>
      <MeetingsManagement />
    </MemoryRouter>,
  )

const getMeetingCard = async (title) => (await screen.findByRole('heading', { name: title })).closest('article')

describe('MeetingsManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('lists the meetings with their status', async () => {
    fetchMeetings.mockResolvedValue([DRAFT_MEETING, CURRENT_MEETING, HELD_MEETING])
    renderPage()

    expect(within(await getMeetingCard(DRAFT_MEETING.title)).getByText('Borrador')).toBeTruthy()
    expect(within(await getMeetingCard(CURRENT_MEETING.title)).getByText('Publicada')).toBeTruthy()
    expect(within(await getMeetingCard(HELD_MEETING.title)).getByText('Celebrada')).toBeTruthy()
  })

  it('shows only the action that fits each meeting', async () => {
    fetchMeetings.mockResolvedValue([DRAFT_MEETING, CURRENT_MEETING, HELD_MEETING])
    renderPage()

    expect(within(await getMeetingCard(DRAFT_MEETING.title)).getByRole('button', { name: 'Publicar' })).toBeTruthy()
    expect(within(await getMeetingCard(CURRENT_MEETING.title)).getByRole('button', { name: 'Despublicar' })).toBeTruthy()
    expect(within(await getMeetingCard(HELD_MEETING.title)).queryByRole('button')).toBeNull()
  })

  it('updates the status of a meeting after publishing it', async () => {
    fetchMeetings.mockResolvedValue([DRAFT_MEETING])
    updateMeetingStatus.mockResolvedValue({ ...DRAFT_MEETING, status: 'published' })
    renderPage()

    fireEvent.click(within(await getMeetingCard(DRAFT_MEETING.title)).getByRole('button', { name: 'Publicar' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Publicar' }))

    expect(await screen.findByText('Publicada')).toBeTruthy()
    expect(fetchMeetings).toHaveBeenCalledTimes(1)
  })

  it('links to the new meeting page', async () => {
    fetchMeetings.mockResolvedValue([])
    renderPage()

    expect(await screen.findByText('Todavía no hay juntas.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Nueva junta' }).getAttribute('href')).toBe(NEW_MEETING_PATH)
  })

  it('shows an error when the meetings cannot be loaded', async () => {
    fetchMeetings.mockRejectedValue(new Error(FETCH_ERROR))
    renderPage()

    expect(await screen.findByText(FETCH_ERROR)).toBeTruthy()
  })
})
