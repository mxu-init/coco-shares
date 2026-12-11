import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import UserForm from './UserForm'
import { EMPTY_USER_FORM, PERSONAL_DATA_MODES } from './userFormData'

const MANAGER_FORM = { ...EMPTY_USER_FORM, role: 'manager' }

const SAVED_MANAGER_FORM = {
  ...MANAGER_FORM,
  first_name: 'Lucía',
  last_name: 'Gómez Pérez',
  tax_id: '12345678Z',
  email: 'lucia.gomez@correo.es',
}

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

const renderEditForm = (props = {}) => {
  const onSubmit = vi.fn().mockResolvedValue()
  render(
    <UserForm
      initialForm={SAVED_MANAGER_FORM}
      submitLabel="Guardar cambios"
      onSubmit={onSubmit}
      includesShareholder={false}
      {...props}
    />,
  )
  return onSubmit
}

const fillField = (container, name, value) =>
  fireEvent.change(container.querySelector(`input[name="${name}"]`), { target: { value } })

const chooseLegalEntity = () => fireEvent.click(screen.getByLabelText('Persona jurídica'))

const chooseIndividual = () => fireEvent.click(screen.getByLabelText('Persona física'))

describe('UserForm', () => {
  afterEach(cleanup)

  it('limits the text fields to the API maximum lengths', () => {
    const { container } = renderForm()
    Object.entries({ first_name: 100, tax_id: 20, email: 255, address: 255 }).forEach(([name, maxLength]) => {
      expect(container.querySelector(`input[name="${name}"]`).getAttribute('maxlength')).toBe(String(maxLength))
    })
  })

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

  it('restores the shareholder record choice when switching back to an individual', () => {
    renderForm()
    chooseLegalEntity()
    chooseIndividual()

    const shareholderCheckbox = screen.getByLabelText('Tiene ficha de accionista')
    expect(shareholderCheckbox.checked).toBe(false)
    expect(shareholderCheckbox.disabled).toBe(false)
  })

  it('keeps the original role when an edited user switches back to an individual', async () => {
    const onSubmit = renderEditForm()
    chooseLegalEntity()
    chooseIndividual()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ role: 'manager', person_type: 'individual' })
  })

  it('does not let an edited user become a legal entity without a shareholder record with representative', () => {
    renderEditForm({ canBeLegalEntity: false })

    expect(screen.getByLabelText('Persona jurídica').disabled).toBe(true)
    expect(screen.getByText(/añade antes su ficha de accionista con representante/)).toBeTruthy()
  })

  it('shows every field but only requires the name and the email when inviting a user', async () => {
    const onSubmit = vi.fn().mockResolvedValue()
    const { container } = render(
      <UserForm
        initialForm={EMPTY_USER_FORM}
        submitLabel="Crear usuario"
        onSubmit={onSubmit}
        personalDataMode={PERSONAL_DATA_MODES.OPTIONAL}
      />,
    )

    expect(screen.getByLabelText(/Apellidos/).required).toBe(false)
    expect(screen.getByLabelText(/^NIF/).required).toBe(false)
    expect(screen.getByLabelText(/Teléfono/).required).toBe(false)
    expect(screen.getByLabelText(/Dirección/).required).toBe(false)

    fillField(container, 'first_name', 'Ana')
    fillField(container, 'email', 'ana.lopez@correo.es')
    fireEvent.click(screen.getByRole('button', { name: 'Crear usuario' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ first_name: 'Ana', email: 'ana.lopez@correo.es', last_name: null, tax_id: null }),
      ),
    )
  })

  it('does not require the NIF while the user has not completed the data', () => {
    renderEditForm({ initialForm: { ...SAVED_MANAGER_FORM, tax_id: '' }, personalDataMode: PERSONAL_DATA_MODES.OPTIONAL })

    expect(screen.getByLabelText(/^NIF/).required).toBe(false)
  })

  it('offers a cancel link to the given path', () => {
    render(
      <MemoryRouter>
        <UserForm initialForm={EMPTY_USER_FORM} submitLabel="Crear usuario" cancelPath="/management/users" onSubmit={vi.fn()} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Cancelar' }).getAttribute('href')).toBe('/management/users')
  })

  it('has no cancel link when no path is given', () => {
    renderForm()

    expect(screen.queryByRole('link', { name: 'Cancelar' })).toBeNull()
  })
})
