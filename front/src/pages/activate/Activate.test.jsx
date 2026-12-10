import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Activate from './Activate'
import { activateAccount, fetchActivationDetails } from '../../services/activationService'
import { REQUIRED_FIELD_MESSAGE } from './activationFormData'

vi.mock('../../services/activationService', () => ({
  activateAccount: vi.fn(),
  fetchActivationDetails: vi.fn(),
}))

const TOKEN = 'activation-token'
const PASSWORD = 'Segura#2026ok'
const INVALID_LINK_MESSAGE = 'No se ha podido activar la cuenta. El enlace puede haber caducado o ya se ha usado.'

const buildDetails = (overrides = {}) => ({
  first_name: 'Ana',
  person_type: 'individual',
  needs_personal_data: true,
  has_shareholder: true,
  last_name: null,
  phone: null,
  address: null,
  ...overrides,
})

const renderPage = (path = `/activate?token=${TOKEN}`) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Activate />
    </MemoryRouter>,
  )

const fill = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

const fillPasswords = () => {
  fill(/Nueva contraseña/, PASSWORD)
  fill(/Repita la contraseña/, PASSWORD)
}

describe('Activate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(cleanup)

  it('shows an error when the link has no token', () => {
    renderPage('/activate')

    expect(screen.getByText(/El enlace de activación no es válido/)).toBeTruthy()
    expect(fetchActivationDetails).not.toHaveBeenCalled()
  })

  it('shows an error when the link is no longer valid', async () => {
    fetchActivationDetails.mockRejectedValue(new Error(INVALID_LINK_MESSAGE))
    renderPage()

    expect(await screen.findByText(INVALID_LINK_MESSAGE)).toBeTruthy()
  })

  it('asks a pending shareholder for the missing data', async () => {
    fetchActivationDetails.mockResolvedValue(buildDetails())
    renderPage()

    expect(await screen.findByText(/Hola, Ana. Complete sus datos/)).toBeTruthy()
    expect(screen.getByLabelText(/Apellidos/).required).toBe(true)
    expect(screen.getByLabelText(/DNI o NIE/).required).toBe(true)
    expect(screen.getByLabelText(/Teléfono/).required).toBe(true)
    expect(screen.getByLabelText(/Dirección/).required).toBe(true)
  })

  it('does not send the form without the tax id', async () => {
    fetchActivationDetails.mockResolvedValue(buildDetails({ has_shareholder: false }))
    renderPage()
    await screen.findByLabelText(/DNI o NIE/)

    fill(/Apellidos/, 'López García')
    fillPasswords()
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }))

    expect(screen.getByText(REQUIRED_FIELD_MESSAGE)).toBeTruthy()
    expect(activateAccount).not.toHaveBeenCalled()
  })

  it('sends the personal data with the password', async () => {
    fetchActivationDetails.mockResolvedValue(buildDetails())
    activateAccount.mockResolvedValue(undefined)
    renderPage()
    await screen.findByLabelText(/DNI o NIE/)

    fill(/Apellidos/, 'López García')
    fill(/DNI o NIE/, '12345678Z')
    fill(/Teléfono/, '600000000')
    fill(/Dirección/, 'Calle Mayor 1, Madrid')
    fillPasswords()
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }))

    await waitFor(() =>
      expect(activateAccount).toHaveBeenCalledWith(TOKEN, {
        last_name: 'López García',
        tax_id: '12345678Z',
        phone: '600000000',
        address: 'Calle Mayor 1, Madrid',
        new_password: PASSWORD,
      }),
    )
    expect(await screen.findByText(/Su cuenta está activada/)).toBeTruthy()
  })

  it('only asks for the password when the data is already complete', async () => {
    fetchActivationDetails.mockResolvedValue(buildDetails({ needs_personal_data: false }))
    activateAccount.mockResolvedValue(undefined)
    renderPage()
    await screen.findByText('Hola, Ana. Elija su nueva contraseña.')

    expect(screen.queryByLabelText(/DNI o NIE/)).toBeNull()
    fillPasswords()
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }))

    await waitFor(() => expect(activateAccount).toHaveBeenCalledWith(TOKEN, { new_password: PASSWORD }))
  })
})
