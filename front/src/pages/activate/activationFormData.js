import { INDIVIDUAL } from '../../personTypes'

export const REQUIRED_FIELD_MESSAGE = 'Este campo es obligatorio'

const valueOrEmpty = (value) => value ?? ''

const valueOrNull = (value) => value.trim() || null

export const buildActivationForm = (details) => ({
  last_name: valueOrEmpty(details.last_name),
  tax_id: valueOrEmpty(details.tax_id),
  phone: valueOrEmpty(details.phone),
  address: valueOrEmpty(details.address),
  password: '',
  passwordConfirmation: '',
})

export const getRequiredPersonalFields = (details) => {
  if (!details.needs_personal_data) return []
  const requiredFields = details.person_type === INDIVIDUAL ? ['last_name', 'tax_id'] : ['tax_id']
  return details.has_shareholder ? [...requiredFields, 'phone', 'address'] : requiredFields
}

export const validatePersonalFields = (formValues, requiredFields) =>
  Object.fromEntries(
    requiredFields.filter((field) => !formValues[field].trim()).map((field) => [field, REQUIRED_FIELD_MESSAGE]),
  )

export const buildActivationData = (formValues, details) => {
  if (!details.needs_personal_data) return { new_password: formValues.password }
  return {
    last_name: details.person_type === INDIVIDUAL ? valueOrNull(formValues.last_name) : null,
    tax_id: valueOrNull(formValues.tax_id),
    phone: valueOrNull(formValues.phone),
    address: valueOrNull(formValues.address),
    new_password: formValues.password,
  }
}
