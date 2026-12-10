import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ProfileForm from './ProfileForm'
import api from '../../services/api'
import { REQUIRED_FIELD_MESSAGE } from './profileFormData'

vi.mock('../../services/api', () => ({ default: { patch: vi.fn() } }))

const CURRENT_USER_PATH = '/auth/me'
const DUPLICATED_TAX_ID_MESSAGE = 'Ya existe un usuario con ese NIF'

const USER = {
  id: 2,
  role: 'user',
  person_type: 'individual',
  first_name: 'Luis',
  last_name: 'Martín López',
  tax_id: '11111111H',
  email: 'luis.martin@ejemplo.com',
  phone: '600000000',
  address: 'C/ Mayor 1, Madrid',
  is_active: true,
}

const SHAREHOLDER_USER = {
  ...USER,
  shareholder: {
    id: 1,
    shares_count: 7044,
    shares_percentage: '5.4200',
    share_capital: '7044.00',
    representative_name: null,
    representative_tax_id: null,
  },
}

const apiError = (status, data) => Object.assign(new Error('Request failed'), { response: { status, data } })

const renderForm = (user = SHAREHOLDER_USER) => {
  const onSaved = vi.fn()
  render(<ProfileForm user={user} onSaved={onSaved} onCancel={vi.fn()} />)
  return onSaved
}

const fillField = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

const submitForm = () => fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

const sentProfileData = () => api.patch.mock.calls[0][1]

describe('ProfileForm', () => {
  beforeEach(() => {
    api.patch.mockReset()
    api.patch.mockResolvedValue({ data: SHAREHOLDER_USER })
  })

  afterEach(cleanup)

  it('shows the email and the shareholding data as read only', () => {
    renderForm()

    expect(screen.getByLabelText('Correo electrónico').disabled).toBe(true)
    expect(screen.getByLabelText('Nº de acciones').disabled).toBe(true)
    expect(screen.getByLabelText('% de acciones').disabled).toBe(true)
    expect(screen.getByLabelText('Capital social').disabled).toBe(true)
    expect(screen.getByLabelText('Representante (opcional)').readOnly).toBe(false)
  })

  it.each([/^Apellidos/, /^Teléfono/, /^Dirección/])('requires %s and does not send the form', (label) => {
    renderForm()
    fillField(label, ' ')
    submitForm()

    expect(screen.getByText(REQUIRED_FIELD_MESSAGE)).toBeTruthy()
    expect(api.patch).not.toHaveBeenCalled()
  })

  it('sends only the editable fields and returns the saved user', async () => {
    const onSaved = renderForm()
    fillField(/^Nombre/, 'Ana')
    fillField('Representante (opcional)', 'Pedro Ruiz')
    submitForm()

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(SHAREHOLDER_USER))
    expect(api.patch).toHaveBeenCalledWith(CURRENT_USER_PATH, {
      person_type: 'individual',
      first_name: 'Ana',
      last_name: 'Martín López',
      tax_id: '11111111H',
      phone: '600000000',
      address: 'C/ Mayor 1, Madrid',
      shareholder: { representative_name: 'Pedro Ruiz', representative_tax_id: null },
    })
  })

  it('does not send representative data when the user has no shareholder record', async () => {
    const onSaved = renderForm(USER)
    submitForm()

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(sentProfileData()).not.toHaveProperty('shareholder')
  })

  it('sends no last name when the user becomes a legal entity', async () => {
    const onSaved = renderForm()
    fireEvent.click(screen.getByLabelText('Persona jurídica'))
    fillField(/^NIF\s*\*?$/, 'B12345674')
    fillField(/^Representante/, 'Carmen Ortiz Ruiz')

    expect(screen.queryByLabelText(/^Apellidos/)).toBeNull()
    submitForm()

    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(sentProfileData()).toMatchObject({ person_type: 'legal_entity', last_name: null, tax_id: 'B12345674' })
  })

  it('requires a representative when the user becomes a legal entity', () => {
    renderForm()
    fireEvent.click(screen.getByLabelText('Persona jurídica'))
    fillField(/^NIF\s*\*?$/, 'B12345674')
    submitForm()

    expect(screen.getByText(REQUIRED_FIELD_MESSAGE)).toBeTruthy()
    expect(api.patch).not.toHaveBeenCalled()
  })

  it('does not let a user without shareholder record become a legal entity', () => {
    renderForm(USER)

    expect(screen.getByLabelText('Persona jurídica').disabled).toBe(true)
  })

  it('shows the API error in Spanish and keeps the form open', async () => {
    api.patch.mockRejectedValue(apiError(409, { detail: DUPLICATED_TAX_ID_MESSAGE }))
    const onSaved = renderForm()
    submitForm()

    expect(await screen.findByText(DUPLICATED_TAX_ID_MESSAGE)).toBeTruthy()
    expect(onSaved).not.toHaveBeenCalled()
  })
})
