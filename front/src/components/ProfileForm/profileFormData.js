export const INDIVIDUAL = 'individual'
export const LEGAL_ENTITY = 'legal_entity'
export const REQUIRED_FIELD_MESSAGE = 'Este campo es obligatorio'

export const FIELD_MAX_LENGTHS = {
  first_name: 100,
  last_name: 150,
  tax_id: 20,
  phone: 20,
  address: 255,
  representative_name: 200,
  representative_tax_id: 20,
}

const valueOrEmpty = (value) => value ?? ''

const valueOrNull = (value) => value.trim() || null

export const buildProfileForm = (user) => ({
  person_type: user.person_type,
  first_name: user.first_name,
  last_name: valueOrEmpty(user.last_name),
  tax_id: user.tax_id,
  phone: valueOrEmpty(user.phone),
  address: valueOrEmpty(user.address),
  representative_name: valueOrEmpty(user.shareholder?.representative_name),
  representative_tax_id: valueOrEmpty(user.shareholder?.representative_tax_id),
})

const buildRepresentativeData = (form) => ({
  representative_name: valueOrNull(form.representative_name),
  representative_tax_id: valueOrNull(form.representative_tax_id),
})

export const buildProfileData = (form, hasShareholder) => {
  const personalData = {
    person_type: form.person_type,
    first_name: form.first_name.trim(),
    last_name: form.person_type === INDIVIDUAL ? form.last_name.trim() : null,
    tax_id: form.tax_id.trim(),
    phone: valueOrNull(form.phone),
    address: valueOrNull(form.address),
  }
  if (!hasShareholder) return personalData
  return { ...personalData, shareholder: buildRepresentativeData(form) }
}

const getRequiredFields = (form, hasShareholder) => [
  'first_name',
  'tax_id',
  ...(form.person_type === INDIVIDUAL ? ['last_name'] : []),
  ...(hasShareholder ? ['phone', 'address'] : []),
  ...(hasShareholder && form.person_type === LEGAL_ENTITY ? ['representative_name'] : []),
]

export const validateProfileForm = (form, hasShareholder) =>
  Object.fromEntries(
    getRequiredFields(form, hasShareholder)
      .filter((field) => !form[field].trim())
      .map((field) => [field, REQUIRED_FIELD_MESSAGE]),
  )
