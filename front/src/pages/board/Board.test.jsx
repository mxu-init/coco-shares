import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import {
  createBoardMember,
  deleteBoardMember,
  fetchBoardMembers,
  updateBoardMember,
} from '../../services/boardMemberService'
import { REELECTION_BEFORE_APPOINTMENT_MESSAGE } from '../../components/BoardMemberDialog/boardMemberFormValidation'
import Board from './Board'

vi.mock('../../services/boardMemberService', () => ({
  fetchBoardMembers: vi.fn(),
  createBoardMember: vi.fn(),
  updateBoardMember: vi.fn(),
  deleteBoardMember: vi.fn(),
}))

const TABLE_COLUMNS = ['Consejero', 'Cargo', 'Tipo de consejero', 'Primer nombramiento', 'Última reelección']

const president = {
  id: 1,
  full_name: 'Fernando Álvarez Soto',
  position: 'Presidente',
  director_type: 'Consejero delegado',
  first_appointed_at: '1991-06-22',
  last_reelected_at: '2022-06-29',
}

const secretary = {
  id: 2,
  full_name: 'Raquel Domínguez León',
  position: 'Secretaria',
  director_type: null,
  first_appointed_at: '2025-06-27',
  last_reelected_at: null,
}

const setScreen = (isDesktop) =>
  vi.stubGlobal('matchMedia', (query) => ({
    matches: isDesktop,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

const renderBoard = (role) =>
  render(
    <ThemeProvider theme={theme}>
      <Board currentUser={{ id: 9, role }} />
    </ThemeProvider>,
  )

const getRowTexts = (row) => within(row).getAllByRole('cell').map((cell) => cell.textContent)

const typeInField = (dialog, label, value) =>
  fireEvent.change(within(dialog).getByLabelText(label, { exact: false }), { target: { value } })

describe('Board', () => {
  beforeEach(() => {
    fetchBoardMembers.mockResolvedValue([president, secretary])
    setScreen(true)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('shows a loading indicator while the board is being fetched', () => {
    fetchBoardMembers.mockReturnValue(new Promise(() => {}))
    renderBoard('user')

    expect(screen.getByRole('progressbar', { name: 'Cargando consejo de administración' })).toBeTruthy()
  })

  it('shows the board members table with formatted dates to a shareholder, without management actions', async () => {
    renderBoard('user')

    const table = await screen.findByRole('table', { name: 'Consejo de administración' })
    const columnNames = within(table)
      .getAllByRole('columnheader')
      .map((column) => column.textContent)
    const [, presidentRow, secretaryRow] = within(table).getAllByRole('row')

    expect(columnNames).toEqual(TABLE_COLUMNS)
    expect(getRowTexts(presidentRow)).toEqual([
      'Fernando Álvarez Soto',
      'Presidente',
      'Consejero delegado',
      '22/06/1991',
      '29/06/2022',
    ])
    expect(getRowTexts(secretaryRow)).toEqual(['Raquel Domínguez León', 'Secretaria', '—', '27/06/2025', '—'])
    expect(screen.queryByRole('button', { name: 'Añadir consejero' })).toBeNull()
    expect(screen.queryByRole('button', { name: /Editar a/ })).toBeNull()
  })

  it('shows one card per board member on mobile', async () => {
    setScreen(false)
    renderBoard('user')

    const cards = await screen.findAllByRole('article')

    expect(cards).toHaveLength(2)
    expect(within(cards[0]).getByRole('heading', { name: 'Fernando Álvarez Soto' })).toBeTruthy()
    expect(within(cards[0]).getByText('Presidente · Consejero delegado')).toBeTruthy()
    expect(within(cards[1]).getByText('Secretaria')).toBeTruthy()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it.each(['admin', 'manager'])('lets the %s add, edit and delete board members', async (role) => {
    renderBoard(role)

    await screen.findByRole('table')

    expect(screen.getByRole('button', { name: 'Añadir consejero' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Editar a Fernando Álvarez Soto' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Eliminar a Raquel Domínguez León' })).toBeTruthy()
  })

  it('shows a message when the board has no members', async () => {
    fetchBoardMembers.mockResolvedValue([])
    renderBoard('user')

    expect(await screen.findByText('Todavía no hay consejeros registrados.')).toBeTruthy()
  })

  it('shows the error message when the board cannot be loaded', async () => {
    const errorMessage = 'No se ha podido cargar el consejo de administración. Inténtelo de nuevo más tarde.'
    fetchBoardMembers.mockRejectedValue(new Error(errorMessage))
    renderBoard('user')

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
  })

  it('validates the required fields before creating a board member', async () => {
    renderBoard('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir consejero' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir consejero' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir consejero' }))

    expect(within(dialog).getByText('Introduzca el nombre completo')).toBeTruthy()
    expect(within(dialog).getByText('Introduzca el cargo')).toBeTruthy()
    expect(within(dialog).getByText('Introduzca la fecha del primer nombramiento')).toBeTruthy()
    expect(createBoardMember).not.toHaveBeenCalled()
  })

  it('rejects a reelection before the first appointment', async () => {
    renderBoard('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir consejero' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir consejero' })

    typeInField(dialog, 'Nombre completo', 'Miguel Torres Blanco')
    typeInField(dialog, 'Cargo', 'Consejero')
    typeInField(dialog, 'Primer nombramiento', '2026-03-26')
    typeInField(dialog, 'Última reelección', '2026-03-25')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir consejero' }))

    expect(within(dialog).getByText(REELECTION_BEFORE_APPOINTMENT_MESSAGE)).toBeTruthy()
    expect(createBoardMember).not.toHaveBeenCalled()
  })

  it('creates a board member and reloads the board', async () => {
    createBoardMember.mockResolvedValue({ id: 3 })
    renderBoard('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir consejero' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir consejero' })

    typeInField(dialog, 'Nombre completo', '  Miguel Torres Blanco ')
    typeInField(dialog, 'Cargo', 'Consejero')
    typeInField(dialog, 'Primer nombramiento', '2026-03-26')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir consejero' }))

    await waitFor(() => expect(fetchBoardMembers).toHaveBeenCalledTimes(2))
    expect(createBoardMember).toHaveBeenCalledWith({
      full_name: 'Miguel Torres Blanco',
      position: 'Consejero',
      director_type: null,
      first_appointed_at: '2026-03-26',
      last_reelected_at: null,
    })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('sends only the changed fields when editing a board member', async () => {
    updateBoardMember.mockResolvedValue(president)
    renderBoard('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Editar a Fernando Álvarez Soto' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar consejero' })

    expect(within(dialog).getByLabelText('Nombre completo', { exact: false }).value).toBe('Fernando Álvarez Soto')
    typeInField(dialog, 'Cargo', 'Presidente de honor')
    typeInField(dialog, 'Última reelección', '')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() =>
      expect(updateBoardMember).toHaveBeenCalledWith(1, { position: 'Presidente de honor', last_reelected_at: null }),
    )
  })

  it('shows the API error and keeps the dialog open when saving fails', async () => {
    const errorMessage = 'Consejero no encontrado'
    updateBoardMember.mockRejectedValue(new Error(errorMessage))
    renderBoard('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Editar a Raquel Domínguez León' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar consejero' })

    typeInField(dialog, 'Cargo', 'Vicesecretaria')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect((await within(dialog).findByRole('alert')).textContent).toBe(errorMessage)
  })

  it('deletes a board member after confirming it', async () => {
    deleteBoardMember.mockResolvedValue()
    renderBoard('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar a Raquel Domínguez León' }))
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar a Raquel Domínguez León?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(fetchBoardMembers).toHaveBeenCalledTimes(2))
    expect(deleteBoardMember).toHaveBeenCalledWith(2)
  })

  it('keeps the board member when the deletion is cancelled', async () => {
    renderBoard('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar a Raquel Domínguez León' }))

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(deleteBoardMember).not.toHaveBeenCalled()
  })
})
