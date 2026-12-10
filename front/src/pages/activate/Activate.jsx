import { Alert, Button, CircularProgress, Container, Paper, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, useSearchParams } from 'react-router-dom'
import { useActivationDetails } from '../../hooks/useActivationDetails'
import { INDIVIDUAL } from '../../personTypes'
import { activateAccount } from '../../services/activationService'
import { USER_FIELD_MAX_LENGTHS } from '../../userFieldLimits'
import {
  buildActivationData,
  buildActivationForm,
  getRequiredPersonalFields,
  validatePersonalFields,
} from './activationFormData'
import { PASSWORD_RULES_MESSAGE, validateActivationForm } from './activationFormValidation'

const LOGIN_PATH = '/login'
const MISSING_TOKEN_MESSAGE = 'El enlace de activación no es válido. Pida uno nuevo al administrador.'
const PAGE_SX = { py: { xs: 4, md: 8 } }

const PERSONAL_FIELDS = [
  { name: 'last_name', label: 'Apellidos', isIndividualOnly: true, autoComplete: 'family-name' },
  { name: 'tax_id', label: 'NIF', autoComplete: 'off' },
  { name: 'phone', label: 'Teléfono', type: 'tel', autoComplete: 'tel' },
  { name: 'address', label: 'Dirección', autoComplete: 'street-address' },
]

const PASSWORD_FIELDS = [
  { name: 'password', label: 'Nueva contraseña', helperText: PASSWORD_RULES_MESSAGE },
  { name: 'passwordConfirmation', label: 'Repita la contraseña' },
]

const getTaxIdLabel = (details) => (details.person_type === INDIVIDUAL ? 'DNI o NIE' : 'NIF')

const getVisiblePersonalFields = (details) => {
  if (!details.needs_personal_data) return []
  return PERSONAL_FIELDS.filter((field) => !field.isIndividualOnly || details.person_type === INDIVIDUAL).map(
    (field) => (field.name === 'tax_id' ? { ...field, label: getTaxIdLabel(details) } : field),
  )
}

function ActivationForm({ token, details, onActivated }) {
  const [formValues, setFormValues] = useState(() => buildActivationForm(details))
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const requiredFields = getRequiredPersonalFields(details)
  const personalFields = getVisiblePersonalFields(details)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((currentValues) => ({ ...currentValues, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = {
      ...validatePersonalFields(formValues, requiredFields),
      ...validateActivationForm(formValues),
    }
    setFieldErrors(validationErrors)
    setSubmitError('')
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await activateAccount(token, buildActivationData(formValues, details))
      onActivated()
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const buildFieldProps = ({ name, label, type = 'text', autoComplete, helperText }) => ({
    id: `activation-${name}`,
    name,
    label,
    type,
    autoComplete,
    required: requiredFields.includes(name),
    value: formValues[name],
    onChange: handleChange,
    error: Boolean(fieldErrors[name]),
    helperText: fieldErrors[name] || helperText,
    fullWidth: true,
    slotProps: { htmlInput: { maxLength: USER_FIELD_MAX_LENGTHS[name] } },
  })

  return (
    <Paper
      component="form"
      variant="outlined"
      noValidate
      onSubmit={handleSubmit}
      sx={{ p: { xs: 3, md: 4 }, borderRadius: 1.5 }}
    >
      <Stack spacing={2.5}>
        {submitError && <Alert severity="error">{submitError}</Alert>}
        {personalFields.length > 0 && (
          <Typography variant="h3" component="h2">
            Sus datos
          </Typography>
        )}
        {personalFields.map((field) => (
          <TextField key={field.name} {...buildFieldProps(field)} />
        ))}
        {personalFields.length > 0 && (
          <Typography variant="h3" component="h2">
            Contraseña
          </Typography>
        )}
        {PASSWORD_FIELDS.map((field) => (
          <TextField key={field.name} {...buildFieldProps({ ...field, type: 'password', autoComplete: 'new-password' })} />
        ))}
        <Button type="submit" variant="contained" disabled={isSubmitting} fullWidth sx={{ minHeight: 48 }}>
          {isSubmitting ? 'Activando…' : 'Activar cuenta'}
        </Button>
      </Stack>
    </Paper>
  )
}

function Activate() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const { details, errorMessage, isLoading } = useActivationDetails(token)
  const [isActivated, setIsActivated] = useState(false)

  if (!token || errorMessage) {
    return (
      <Container maxWidth="xs" sx={PAGE_SX}>
        <Alert severity="error">{errorMessage || MISSING_TOKEN_MESSAGE}</Alert>
      </Container>
    )
  }

  if (isLoading) {
    return (
      <Container maxWidth="xs" sx={{ ...PAGE_SX, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress aria-label="Cargando" />
      </Container>
    )
  }

  if (isActivated) {
    return (
      <Container maxWidth="xs" sx={PAGE_SX}>
        <Stack spacing={3}>
          <Alert severity="success">Su cuenta está activada. Ya puede iniciar sesión con su nueva contraseña.</Alert>
          <Button component={RouterLink} to={LOGIN_PATH} variant="contained" sx={{ minHeight: 48 }}>
            Ir a iniciar sesión
          </Button>
        </Stack>
      </Container>
    )
  }

  return (
    <Container maxWidth={details.needs_personal_data ? 'sm' : 'xs'} sx={PAGE_SX}>
      <Typography variant="overline" component="p" sx={{ color: 'accentText' }}>
        Portal del accionista
      </Typography>
      <Typography variant="h1" sx={{ mb: 1 }}>
        Activar cuenta
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        {details.needs_personal_data
          ? `Hola, ${details.first_name}. Complete sus datos y elija su contraseña para entrar en el portal.`
          : `Hola, ${details.first_name}. Elija su nueva contraseña.`}
      </Typography>
      <ActivationForm token={token} details={details} onActivated={() => setIsActivated(true)} />
    </Container>
  )
}

export default Activate
