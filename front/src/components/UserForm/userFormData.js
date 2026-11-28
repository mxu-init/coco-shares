export const INDIVIDUAL = 'individual'
export const LEGAL_ENTITY = 'legal_entity'

const SHAREHOLDER_FIELDS = [
  'shares_count',
  'shares_percentage',
  'share_capital',
  'representative_name',
  'representative_tax_id',
]

export const EMPTY_USER_FORM = {
  role: 'user',
  person_type: INDIVIDUAL,
  first_name: '',
  last_name: '',
  tax_id: '',
  email: '',
  phone: '',
  address: '',
  has_shareholder: false,
  shares_count: '',
  shares_percentage: '',
  share_capital: '',
  representative_name: '',
  representative_tax_id: '',
}

const valueOrNull = (value) => value.trim() || null

const valueOrEmpty = (value) => (value === null || value === undefined ? '' : String(value))

const buildShareholder = (form) => ({
  shares_count: Number(form.shares_count),
  shares_percentage: form.shares_percentage,
  share_capital: form.share_capital,
  representative_name: valueOrNull(form.representative_name),
  representative_tax_id: valueOrNull(form.representative_tax_id),
})

export const buildUserData = (form) => ({
  role: form.role,
  person_type: form.person_type,
  first_name: form.first_name.trim(),
  last_name: form.person_type === INDIVIDUAL ? form.last_name.trim() : null,
  tax_id: form.tax_id.trim(),
  email: form.email.trim(),
  phone: valueOrNull(form.phone),
  address: valueOrNull(form.address),
  shareholder: form.has_shareholder ? buildShareholder(form) : null,
})

const buildShareholderForm = (shareholder) => {
  if (!shareholder) return {}
  const shareholderValues = SHAREHOLDER_FIELDS.map((field) => [field, valueOrEmpty(shareholder[field])])
  return { ...Object.fromEntries(shareholderValues), has_shareholder: true }
}

export const buildUserForm = (user) => ({
  ...EMPTY_USER_FORM,
  role: user.role,
  person_type: user.person_type,
  first_name: user.first_name,
  last_name: valueOrEmpty(user.last_name),
  tax_id: user.tax_id,
  email: user.email,
  phone: valueOrEmpty(user.phone),
  address: valueOrEmpty(user.address),
  ...buildShareholderForm(user.shareholder),
})
