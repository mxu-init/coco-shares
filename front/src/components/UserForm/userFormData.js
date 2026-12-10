import { INDIVIDUAL, LEGAL_ENTITY } from '../../personTypes'
import { SHAREHOLDER_ROLE } from '../../userRoles'

export const PERSONAL_DATA_MODES = {
  HIDDEN: 'hidden',
  OPTIONAL: 'optional',
  REQUIRED: 'required',
}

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

export const applyPersonTypeRules = (form) =>
  form.person_type === LEGAL_ENTITY ? { ...form, role: SHAREHOLDER_ROLE, has_shareholder: true } : form

const valueOrNull = (value) => value.trim() || null

const valueOrEmpty = (value) => (value === null || value === undefined ? '' : String(value))

const buildShareholder = (form) => ({
  shares_count: Number(form.shares_count),
  shares_percentage: form.shares_percentage,
  share_capital: form.share_capital,
  representative_name: valueOrNull(form.representative_name),
  representative_tax_id: valueOrNull(form.representative_tax_id),
})

export const buildPersonalData = (form) => ({
  role: form.role,
  person_type: form.person_type,
  first_name: form.first_name.trim(),
  last_name: form.person_type === INDIVIDUAL ? valueOrNull(form.last_name) : null,
  tax_id: valueOrNull(form.tax_id),
  email: form.email.trim(),
  phone: valueOrNull(form.phone),
  address: valueOrNull(form.address),
})

export const buildUserData = (form) => ({
  ...buildPersonalData(form),
  shareholder: form.has_shareholder ? buildShareholder(form) : null,
})

export const buildUserForm = (user) => ({
  ...EMPTY_USER_FORM,
  role: user.role,
  person_type: user.person_type,
  first_name: user.first_name,
  last_name: valueOrEmpty(user.last_name),
  tax_id: valueOrEmpty(user.tax_id),
  email: user.email,
  phone: valueOrEmpty(user.phone),
  address: valueOrEmpty(user.address),
  has_shareholder: Boolean(user.shareholder),
})
