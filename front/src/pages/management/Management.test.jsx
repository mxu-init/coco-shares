import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Management from './Management'

const MEETINGS_PATH = '/management/meetings'
const USERS_PATH = '/management/users'

const renderManagement = (role, path = MEETINGS_PATH) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/management" element={<Management currentUser={{ role }} />}>
          <Route path="*" element={<p>Contenido de la sección</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

const getSectionLabels = () => screen.getAllByRole('link').map((link) => link.textContent)

describe('Management', () => {
  afterEach(cleanup)

  it('shows the users section to admins', () => {
    renderManagement('admin')

    expect(getSectionLabels()).toEqual(['Juntas', 'Usuarios', 'Textos editables'])
    expect(screen.getByRole('link', { name: 'Usuarios' }).getAttribute('href')).toBe(USERS_PATH)
  })

  it('hides the users section from managers', () => {
    renderManagement('manager')

    expect(getSectionLabels()).toEqual(['Juntas', 'Textos editables'])
  })

  it('marks the users section as active on its subpages', () => {
    renderManagement('admin', `${USERS_PATH}/5/edit`)

    expect(screen.getByRole('link', { name: 'Usuarios' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Juntas' }).getAttribute('aria-current')).toBeNull()
  })
})
