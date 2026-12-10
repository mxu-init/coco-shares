import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Grid,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material'
import { INDIVIDUAL, LEGAL_ENTITY, PERSON_TYPE_LABELS } from '../../personTypes'
import { USER_FIELD_MAX_LENGTHS } from '../../userFieldLimits'
import { PERSONAL_DATA_MODES, applyPersonTypeRules, buildPersonalData, buildUserData } from './userFormData'

const ROLE_OPTIONS = [
  { value: 'user', label: 'Accionista' },
  { value: 'manager', label: 'Manager' },
  { value: 'admin', label: 'Administrador' },
]

const LEGAL_ENTITY_ROLE_HELPER = 'Una persona jurídica siempre es accionista'
const LEGAL_ENTITY_SHAREHOLDER_HELPER = 'Obligatoria para una persona jurídica'
const LEGAL_ENTITY_UNAVAILABLE_HELPER =
  'Para que sea persona jurídica, añade antes su ficha de accionista con representante desde el detalle del usuario'

const INVITATION_HINT =
  'El usuario recibirá un correo con un enlace para completar sus datos (apellidos, NIF, teléfono y dirección) y elegir su contraseña.'

const FULL_WIDTH = 12
const PERSON_TYPE_ALIGNMENT_SX = { display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }
const PERSON_TYPE_LABEL_SX = { textAlign: { xs: 'left', md: 'right' } }

const FIELD_SIZES = {
  role: { xs: FULL_WIDTH, md: 6 },
  personType: { xs: FULL_WIDTH, md: 6 },
  firstName: { xs: FULL_WIDTH, sm: 6 },
  lastName: { xs: FULL_WIDTH, sm: 6 },
  taxId: { xs: 6, md: 3 },
  phone: { xs: 6, md: 3 },
  email: { xs: FULL_WIDTH, md: 6 },
  address: FULL_WIDTH,
  sharesCount: { xs: 6, sm: 4 },
  sharesPercentage: { xs: 6, sm: 4 },
  shareCapital: { xs: FULL_WIDTH, sm: 4 },
  representativeName: { xs: FULL_WIDTH, sm: 6, md: 8 },
  representativeTaxId: { xs: FULL_WIDTH, sm: 6, md: 4 },
}

function FormField({ size, slotProps, ...textFieldProps }) {
  const htmlInput = { maxLength: USER_FIELD_MAX_LENGTHS[textFieldProps.name], ...slotProps?.htmlInput }
  return (
    <Grid size={size}>
      <TextField fullWidth {...textFieldProps} slotProps={{ ...slotProps, htmlInput }} />
    </Grid>
  )
}

function ShareholderFields({ form, onChange, isLegalEntity }) {
  return (
    <Box component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
      <Typography component="legend" variant="h3" sx={{ mb: 2 }}>
        Ficha de accionista
      </Typography>
      <Grid container spacing={2}>
        <FormField size={FIELD_SIZES.sharesCount} label="Nº de acciones" name="shares_count" type="number" required value={form.shares_count} onChange={onChange} slotProps={{ htmlInput: { min: 0, step: 1 } }} />
        <FormField size={FIELD_SIZES.sharesPercentage} label="% de acciones" name="shares_percentage" type="number" required value={form.shares_percentage} onChange={onChange} slotProps={{ htmlInput: { min: 0, max: 100, step: 0.0001 } }} />
        <FormField size={FIELD_SIZES.shareCapital} label="Capital social (€)" name="share_capital" type="number" required value={form.share_capital} onChange={onChange} slotProps={{ htmlInput: { min: 0, step: 0.01 } }} />
        <FormField size={FIELD_SIZES.representativeName} label={isLegalEntity ? 'Representante' : 'Representante (opcional)'} name="representative_name" required={isLegalEntity} value={form.representative_name} onChange={onChange} />
        <FormField size={FIELD_SIZES.representativeTaxId} label="NIF del representante (opcional)" name="representative_tax_id" value={form.representative_tax_id} onChange={onChange} />
      </Grid>
    </Box>
  )
}

function UserForm({
  initialForm,
  submitLabel,
  onSubmit,
  includesShareholder = true,
  canBeLegalEntity = true,
  personalDataMode = PERSONAL_DATA_MODES.REQUIRED,
}) {
  const [form, setForm] = useState(initialForm)
  const [errorMessage, setErrorMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const effectiveForm = applyPersonTypeRules(form)
  const isIndividual = form.person_type === INDIVIDUAL
  const isLegalEntity = form.person_type === LEGAL_ENTITY
  const showsPersonalData = personalDataMode !== PERSONAL_DATA_MODES.HIDDEN
  const requiresPersonalData = personalDataMode === PERSONAL_DATA_MODES.REQUIRED

  const updateField = (event) => {
    const { name, value, type, checked } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: type === 'checkbox' ? checked : value }))
  }

  const submitForm = async (event) => {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)
    try {
      await onSubmit(includesShareholder ? buildUserData(effectiveForm) : buildPersonalData(effectiveForm))
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Box component="form" onSubmit={submitForm} sx={{ display: 'grid', gap: 3 }}>
      <Grid container spacing={2}>
        <FormField size={FIELD_SIZES.role} select label="Rol" name="role" required disabled={isLegalEntity} helperText={isLegalEntity && LEGAL_ENTITY_ROLE_HELPER} value={effectiveForm.role} onChange={updateField}>
          {ROLE_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </FormField>
        <Grid size={FIELD_SIZES.personType} sx={PERSON_TYPE_ALIGNMENT_SX}>
          <FormControl>
            <FormLabel id="person-type-label" sx={PERSON_TYPE_LABEL_SX}>
              Tipo de persona
            </FormLabel>
            <RadioGroup row aria-labelledby="person-type-label" name="person_type" value={form.person_type} onChange={updateField}>
              <FormControlLabel value={INDIVIDUAL} control={<Radio />} label={PERSON_TYPE_LABELS[INDIVIDUAL]} />
              <FormControlLabel value={LEGAL_ENTITY} control={<Radio />} label={PERSON_TYPE_LABELS[LEGAL_ENTITY]} disabled={!canBeLegalEntity} sx={{ mr: 0 }} />
            </RadioGroup>
            {!canBeLegalEntity && <FormHelperText sx={PERSON_TYPE_LABEL_SX}>{LEGAL_ENTITY_UNAVAILABLE_HELPER}</FormHelperText>}
          </FormControl>
        </Grid>
        <FormField size={isIndividual ? FIELD_SIZES.firstName : FULL_WIDTH} label={isIndividual ? 'Nombre' : 'Razón social'} name="first_name" required value={form.first_name} onChange={updateField} />
        {showsPersonalData && isIndividual && <FormField size={FIELD_SIZES.lastName} label="Apellidos" name="last_name" required={requiresPersonalData} value={form.last_name} onChange={updateField} />}
        {showsPersonalData && <FormField size={FIELD_SIZES.taxId} label="NIF" name="tax_id" required={requiresPersonalData} value={form.tax_id} onChange={updateField} />}
        {showsPersonalData && <FormField size={FIELD_SIZES.phone} label="Teléfono" name="phone" type="tel" required={requiresPersonalData && effectiveForm.has_shareholder} value={form.phone} onChange={updateField} />}
        <FormField size={FIELD_SIZES.email} label="Correo electrónico" name="email" type="email" required value={form.email} onChange={updateField} />
        {showsPersonalData && <FormField size={FIELD_SIZES.address} label="Dirección" name="address" required={requiresPersonalData && effectiveForm.has_shareholder} value={form.address} onChange={updateField} />}
        {includesShareholder && (
          <Grid size={FULL_WIDTH}>
            <FormControlLabel
              control={<Checkbox name="has_shareholder" checked={effectiveForm.has_shareholder} disabled={isLegalEntity} onChange={updateField} />}
              label="Tiene ficha de accionista"
            />
            {isLegalEntity && <FormHelperText>{LEGAL_ENTITY_SHAREHOLDER_HELPER}</FormHelperText>}
          </Grid>
        )}
      </Grid>
      {includesShareholder && effectiveForm.has_shareholder && <ShareholderFields form={form} onChange={updateField} isLegalEntity={isLegalEntity} />}
      {!showsPersonalData && <Alert severity="info">{INVITATION_HINT}</Alert>}
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <Button type="submit" variant="contained" disabled={isSubmitting} sx={{ justifySelf: { xs: 'stretch', md: 'end' } }}>
        {submitLabel}
      </Button>
    </Box>
  )
}

export default UserForm
