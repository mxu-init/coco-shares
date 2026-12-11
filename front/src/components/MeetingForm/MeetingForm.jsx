import { useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material'
import MeetingStepper from '../MeetingStepper/MeetingStepper'
import NextStepButton from '../NextStepButton/NextStepButton'
import { CALLS_STEP, DATA_STEP, MEETING_FORM_STEPS } from '../MeetingStepper/meetingSteps'
import { buildMeetingTitle, fillAnnouncement, regenerateTexts, updateCallsInTexts } from './meetingAnnouncement'
import { EXTRAORDINARY, ORDINARY, buildMeetingData, buildMeetingUpdateData, haveCallsChanged } from './meetingFormData'
import { validateCallsStep, validateDataStep } from './meetingFormValidation'
import { FORM_ACTIONS_SX } from '../../formActions'

const FULL_WIDTH = 12
const HALF_WIDTH = { xs: FULL_WIDTH, md: 6 }
const DATE_TIME_WIDTH = 6
const ANNOUNCEMENT_MIN_ROWS = 12
const LEGAL_TERMS_MIN_ROWS = 6
const LEGAL_TERMS_HELP = 'Se mostrará en el apartado «Marco legal» de esta junta.'
const SHRUNK_LABEL = { inputLabel: { shrink: true } }
const FIELDSET_SX = { border: 0, p: 0, m: 0 }
const TYPE_OPTIONS = [
  { value: ORDINARY, label: 'Ordinaria' },
  { value: EXTRAORDINARY, label: 'Extraordinaria' },
]
const SAVE_DRAFT_LABEL = 'Guardar borrador y continuar'
const SAVE_CHANGES_LABEL = 'Guardar cambios'
const NEW_ANNOUNCEMENT_HELP = 'Se mostrará en el apartado «Anuncio de convocatoria». Si lo deja vacío, se usará el texto predeterminado.'
const EDIT_ANNOUNCEMENT_HELP = 'Se mostrará en el apartado «Anuncio de convocatoria».'
const CALL_GROUPS = [
  { name: 'first_call', legend: '1.ª convocatoria' },
  { name: 'second_call', legend: '2.ª convocatoria (opcional)' },
]

const REGENERATE_DIALOG_TITLE_ID = 'regenerate-announcement-title'
const CALLS_UPDATED_NOTICE =
  'Se han actualizado las fechas, las horas y el lugar en el anuncio. El resto del texto no ha cambiado.'
const REVIEW_CALLS_NOTICE = 'Revise que las fechas, las horas y el lugar del anuncio coinciden con las convocatorias.'

function RegenerateAnnouncementDialog({ canRegenerate, onKeep, onRegenerate }) {
  return (
    <Dialog open onClose={onKeep} aria-labelledby={REGENERATE_DIALOG_TITLE_ID}>
      <DialogTitle id={REGENERATE_DIALOG_TITLE_ID}>¿Regenerar el anuncio con las nuevas convocatorias?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Las fechas del anuncio se han cambiado a mano, así que no se pueden actualizar por separado. Si lo regenera,
          el título y el anuncio se volverán a escribir con la plantilla y se perderán los cambios hechos a mano.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onKeep}>Mantener el texto</Button>
        {canRegenerate && (
          <Button variant="contained" onClick={onRegenerate}>
            Regenerar el anuncio
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

const hasErrors = (errors) => Object.keys(errors).length > 0

function CallFields({ callName, legend, call, errors, onChange }) {
  const getFieldProps = (field) => ({
    name: field,
    value: call[field],
    onChange: (event) => onChange(callName, event),
    error: Boolean(errors[`${callName}.${field}`]),
    helperText: errors[`${callName}.${field}`],
    fullWidth: true,
  })

  return (
    <Grid size={HALF_WIDTH}>
      <Box component="fieldset" sx={FIELDSET_SX}>
        <Typography component="legend" variant="h3" sx={{ mb: 2 }}>
          {legend}
        </Typography>
        <Grid container spacing={2}>
          <Grid size={DATE_TIME_WIDTH}>
            <TextField label="Fecha" type="date" slotProps={SHRUNK_LABEL} {...getFieldProps('date')} />
          </Grid>
          <Grid size={DATE_TIME_WIDTH}>
            <TextField label="Hora" type="time" slotProps={SHRUNK_LABEL} {...getFieldProps('time')} />
          </Grid>
          <Grid size={FULL_WIDTH}>
            <TextField label="Lugar" {...getFieldProps('location')} />
          </Grid>
          <Grid size={FULL_WIDTH}>
            <TextField label="Enlace telemático (opcional)" type="url" placeholder="https://" {...getFieldProps('online_url')} />
          </Grid>
        </Grid>
      </Box>
    </Grid>
  )
}

function MeetingForm({
  initialForm,
  announcementTemplate = '',
  isEditing = false,
  isTypeLocked = false,
  steps = MEETING_FORM_STEPS,
  initialStep = CALLS_STEP,
  submitLabel,
  cancelPath,
  onSubmit,
  onFormChange,
}) {
  const [form, setForm] = useState(initialForm)
  const [activeStep, setActiveStep] = useState(initialStep)
  const [fieldErrors, setFieldErrors] = useState({})
  const [errorMessage, setErrorMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [textsCallsForm, setTextsCallsForm] = useState(initialForm)
  const [textsNotice, setTextsNotice] = useState(null)
  const [isRegenerateDialogOpen, setIsRegenerateDialogOpen] = useState(false)

  const changeForm = (nextForm) => {
    setForm(nextForm)
    onFormChange?.(nextForm)
  }

  const updateField = (event) => {
    const { name, value } = event.target
    changeForm({ ...form, [name]: value })
  }

  const savedForm = isEditing ? initialForm : null
  const dataStepSubmitLabel = submitLabel ?? (isEditing ? SAVE_CHANGES_LABEL : SAVE_DRAFT_LABEL)
  const announcementHelp = isEditing ? EDIT_ANNOUNCEMENT_HELP : NEW_ANNOUNCEMENT_HELP

  const fillGeneratedTexts = (currentForm) => {
    if (isEditing) return currentForm
    return {
      ...currentForm,
      title: buildMeetingTitle(currentForm),
      announcement: announcementTemplate ? fillAnnouncement(announcementTemplate, currentForm) : currentForm.announcement,
    }
  }

  const buildSubmitData = () => (isEditing ? buildMeetingUpdateData(form, savedForm) : buildMeetingData(form))

  const updateType = (event) => {
    const { value } = event.target
    changeForm(fillGeneratedTexts({ ...form, type: value }))
  }

  const updateCallField = (callName, event) => {
    const { name, value } = event.target
    changeForm({ ...form, [callName]: { ...form[callName], [name]: value } })
  }

  const goToDataStep = () => {
    const errors = validateCallsStep(form, savedForm)
    setFieldErrors(errors)
    if (hasErrors(errors)) return
    setActiveStep(DATA_STEP)
    if (!isEditing) {
      changeForm(fillGeneratedTexts(form))
      return
    }
    if (!haveCallsChanged(form, textsCallsForm)) return
    const updatedForm = updateCallsInTexts(form, textsCallsForm)
    setTextsCallsForm(form)
    if (updatedForm) {
      changeForm(updatedForm)
      setTextsNotice(CALLS_UPDATED_NOTICE)
      return
    }
    setIsRegenerateDialogOpen(true)
  }

  const keepTexts = () => {
    setIsRegenerateDialogOpen(false)
    setTextsNotice(REVIEW_CALLS_NOTICE)
  }

  const regenerateAnnouncement = () => {
    setIsRegenerateDialogOpen(false)
    changeForm(regenerateTexts(announcementTemplate, form))
    setTextsNotice(null)
  }

  const saveMeeting = async () => {
    const errors = validateDataStep(form, isEditing)
    setFieldErrors(errors)
    if (hasErrors(errors)) return
    setErrorMessage(null)
    setIsSubmitting(true)
    try {
      await onSubmit(buildSubmitData())
    } catch (error) {
      setErrorMessage(error.message)
    }
    setIsSubmitting(false)
  }

  const submitForm = (event) => {
    event.preventDefault()
    if (activeStep === CALLS_STEP) {
      goToDataStep()
      return
    }
    saveMeeting()
  }

  return (
    <Box component="form" noValidate onSubmit={submitForm} sx={{ display: 'grid', gap: 3 }}>
      <MeetingStepper activeStep={activeStep} steps={steps} />
      {activeStep === CALLS_STEP ? (
        <Grid container spacing={3}>
          {CALL_GROUPS.map(({ name, legend }) => (
            <CallFields key={name} callName={name} legend={legend} call={form[name]} errors={fieldErrors} onChange={updateCallField} />
          ))}
        </Grid>
      ) : (
        <Grid container spacing={2}>
          {textsNotice && (
            <Grid size={FULL_WIDTH}>
              <Alert severity="info">{textsNotice}</Alert>
            </Grid>
          )}
          <Grid size={HALF_WIDTH}>
            <TextField select fullWidth label="Tipo de junta" name="type" value={form.type} onChange={updateType} disabled={isTypeLocked}>
              {TYPE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={FULL_WIDTH}>
            <TextField fullWidth label="Título de la junta" name="title" value={form.title} onChange={updateField} error={Boolean(fieldErrors.title)} helperText={fieldErrors.title || 'Así se mostrará en el anuncio público y en el histórico.'} />
          </Grid>
          <Grid size={FULL_WIDTH}>
            <TextField fullWidth multiline minRows={ANNOUNCEMENT_MIN_ROWS} label="Información de la junta" name="announcement" value={form.announcement} onChange={updateField} error={Boolean(fieldErrors.announcement)} helperText={fieldErrors.announcement || announcementHelp} />
          </Grid>
          {isEditing && (
            <Grid size={FULL_WIDTH}>
              <TextField fullWidth multiline minRows={LEGAL_TERMS_MIN_ROWS} label="Marco legal" name="legal_terms" value={form.legal_terms} onChange={updateField} error={Boolean(fieldErrors.legal_terms)} helperText={fieldErrors.legal_terms || LEGAL_TERMS_HELP} />
            </Grid>
          )}
        </Grid>
      )}
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      {isRegenerateDialogOpen && (
        <RegenerateAnnouncementDialog
          canRegenerate={Boolean(announcementTemplate)}
          onKeep={keepTexts}
          onRegenerate={regenerateAnnouncement}
        />
      )}
      <Box sx={FORM_ACTIONS_SX}>
        {activeStep === CALLS_STEP && cancelPath && (
          <Button component={RouterLink} to={cancelPath}>
            Cancelar
          </Button>
        )}
        {activeStep === DATA_STEP && (
          <Button
            onClick={() => {
              setTextsNotice(null)
              setActiveStep(CALLS_STEP)
            }}
          >
            Anterior
          </Button>
        )}
        <NextStepButton type="submit" disabled={isSubmitting}>
          {activeStep === CALLS_STEP ? 'Siguiente' : dataStepSubmitLabel}
        </NextStepButton>
      </Box>
    </Box>
  )
}

export default MeetingForm
