import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import UserForm from './UserForm'
import { EMPTY_USER_FORM } from './userFormData'

const MANAGER_FORM = { ...EMPTY_USER_FORM, role: 'manager' }

const COMPANY_VALUES = {
  first_name: 'Inversiones Levante S.L.',
  tax_id: 'B12345674',
  phone: '968000000',
  email: 'contactolevante@correo.es',
  address: 'Avenida Libertad 10, Murcia',
  shares_count: '5000',
  shares_percentage: '25',
  share_capital: '5000',
  representative_name: 'Carmen Ortiz Ruiz',
}

const renderForm = () => {
  const onSubmit = vi.fn().mockResolvedValue()
  const { container } = render(<UserForm initialForm={MANAGER_FORM} submitLabel="Crear usuario" onSubmit={onSubmit} />)
  return { container, onSubmit }
}

const fillField = (container, name, value) =>
  fireEvent.change(container.querySelector(`input[name="${name}"]`), { target: { value } })

const chooseLegalEntity = () => fireEvent.click(screen.getByLabelText('Persona jurídica'))

describe('UserForm', () => {
  afterEach(cleanup)

  it('requires a shareholder record for a legal entity', () => {
    renderForm()
    chooseLegalEntity()

    const shareholderCheckbox = screen.getByLabelText('Tiene ficha de accionista')
    expect(shareholderCheckbox.checked).toBe(true)
    expect(shareholderCheckbox.disabled).toBe(true)
    expect(screen.getByText('Obligatoria para una persona jurídica')).toBeTruthy()
    expect(screen.getByLabelText(/^Representante/).required).toBe(true)
  })

  it('creates a legal entity as a shareholder with its record', async () => {
    const { container, onSubmit } = renderForm()
    chooseLegalEntity()

    expect(screen.getByText('Una persona jurídica siempre es accionista')).toBeTruthy()
    Object.entries(COMPANY_VALUES).forEach(([name, value]) => fillField(container, name, value))
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0]).toMatchObject({
      role: 'user',
      person_type: 'legal_entity',
      shareholder: { shares_count: 5000, representative_name: 'Carmen Ortiz Ruiz' },
    })
  })
})
