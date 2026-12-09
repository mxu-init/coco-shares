import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material'
import { updateProfile } from '../../services/authService'
import { INDIVIDUAL, LEGAL_ENTITY, PERSON_TYPE_LABELS } from '../../personTypes'
import { getRoleLabel } from '../../userDetails'
import { USER_FIELD_MAX_LENGTHS } from '../../userFieldLimits'
import { SHAREHOLDER_ROLE } from '../../userRoles'
import ProfileCard from '../ProfileCard/ProfileCard'
import { FULL_ROW_SX, PROFILE_COLUMNS_SX, PROFILE_FIELDS_SX } from '../ProfileCard/profileLayout'
import {
  formatShareCapital,
  formatSharesCount,
  formatSharesPercentage,
} from '../ShareholderList/shareholderFormatters'
import {
  buildProfileData,
  buildProfileForm,
  validateProfileForm,
} from './profileFormData'

const READ_ONLY_HELPER = 'Solo lo puede modificar un administrador'
const SHAREHOLDING_READ_ONLY_NOTE = 'Los datos de accionariado solo los puede modificar un administrador.'

function ReadOnlyField({ label, value, helperText, isFullRow = false }) {
  return (
    <TextField
      label={label}
      value={value}
      helperText={helperText}
      fullWidth
      sx={isFullRow ? FULL_ROW_SX : undefined}
      slotProps={{ input: { readOnly: true } }}
    />
  )
}

function ShareholderFields({ shareholder, buildFieldProps, isLegalEntity }) {
  if (!shareholder) {
    return (
      <Typography variant="body2" color="text.secondary">
        No tiene ficha de accionista.
      </Typography>
    )
  }

  return (
    <Box sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="body2" color="text.secondary">
        {SHAREHOLDING_READ_ONLY_NOTE}
      </Typography>
      <ReadOnlyField label="Nº de acciones" value={formatSharesCount(shareholder.shares_count)} />
      <ReadOnlyField label="% de acciones" value={formatSharesPercentage(shareholder.shares_percentage)} />
      <ReadOnlyField label="Capital social" value={formatShareCapital(shareholder.share_capital)} />
      <TextField
        label={isLegalEntity ? 'Representante' : 'Representante (opcional)'}
        required={isLegalEntity}
        {...buildFieldProps('representative_name')}
      />
      <TextField label="NIF del representante (opcional)" {...buildFieldProps('representative_tax_id')} />
    </Box>
  )
}

function ProfileForm({ user, onSaved, onCancel }) {
  const hasShareholder = Boolean(user.shareholder)
  const canBeLegalEntity = hasShareholder && user.role === SHAREHOLDER_ROLE
  const [form, setForm] = useState(() => buildProfileForm(user))
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isIndividual = form.person_type === INDIVIDUAL

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  const buildFieldProps = (name) => ({
    name,
    value: form[name],
    onChange: updateField,
    error: Boolean(fieldErrors[name]),
    helperText: fieldErrors[name],
    fullWidth: true,
    slotProps: { htmlInput: { maxLength: USER_FIELD_MAX_LENGTHS[name] } },
  })

  const submitForm = async (event) => {
    event.preventDefault()
    const validationErrors = validateProfileForm(form, hasShareholder)
    setFieldErrors(validationErrors)
    setErrorMessage(null)
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      onSaved(await updateProfile(buildProfileData(form, hasShareholder)))
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Box component="form" noValidate onSubmit={submitForm} sx={{ display: 'grid', gap: 3 }}>
      <Box sx={PROFILE_COLUMNS_SX}>
        <ProfileCard title="Datos personales" roleLabel={getRoleLabel(user.role)}>
          <Box sx={PROFILE_FIELDS_SX}>
            <FormControl sx={FULL_ROW_SX}>
              <FormLabel id="profile-person-type-label">Tipo de persona</FormLabel>
              <RadioGroup
                row
                aria-labelledby="profile-person-type-label"
                name="person_type"
                value={form.person_type}
                onChange={updateField}
              >
                <FormControlLabel value={INDIVIDUAL} control={<Radio />} label={PERSON_TYPE_LABELS[INDIVIDUAL]} />
                <FormControlLabel value={LEGAL_ENTITY} control={<Radio />} label={PERSON_TYPE_LABELS[LEGAL_ENTITY]} disabled={!canBeLegalEntity} />
              </RadioGroup>
            </FormControl>
            <TextField
              label={isIndividual ? 'Nombre' : 'Razón social'}
              required
              sx={isIndividual ? undefined : FULL_ROW_SX}
              {...buildFieldProps('first_name')}
            />
            {isIndividual && <TextField label="Apellidos" required {...buildFieldProps('last_name')} />}
            <TextField label="NIF" required {...buildFieldProps('tax_id')} />
            <TextField label="Teléfono" type="tel" required={hasShareholder} {...buildFieldProps('phone')} />
            <TextField label="Dirección" required={hasShareholder} sx={FULL_ROW_SX} {...buildFieldProps('address')} />
            <ReadOnlyField label="Correo electrónico" value={user.email} helperText={READ_ONLY_HELPER} isFullRow />
          </Box>
        </ProfileCard>
        <ProfileCard title="Ficha de accionista">
          <ShareholderFields
            shareholder={user.shareholder}
            buildFieldProps={buildFieldProps}
            isLegalEntity={!isIndividual}
          />
        </ProfileCard>
      </Box>
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
        <Button onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={isSubmitting}>
          Guardar cambios
        </Button>
      </Box>
    </Box>
  )
}

export default ProfileForm
