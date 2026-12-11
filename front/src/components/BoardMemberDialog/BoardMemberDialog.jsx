import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  dialogTitleClasses,
  TextField,
} from '@mui/material'
import { useState } from 'react'
import { createBoardMember, updateBoardMember } from '../../services/boardMemberService'
import {
  buildBoardMemberPayload,
  EMPTY_BOARD_MEMBER_FORM,
  toBoardMemberFormValues,
  validateBoardMemberForm,
} from './boardMemberFormValidation'

const DIALOG_TITLE_ID = 'board-member-dialog-title'

const BOARD_MEMBER_FIELDS = [
  { name: 'full_name', label: 'Nombre completo', required: true },
  { name: 'position', label: 'Cargo', required: true },
  { name: 'director_type', label: 'Tipo de consejero (opcional)' },
  { name: 'first_appointed_at', label: 'Primer nombramiento', type: 'date', required: true },
  { name: 'last_reelected_at', label: 'Última reelección (opcional)', type: 'date' },
]

const pickChangedFields = (payload, originalPayload) =>
  Object.fromEntries(Object.entries(payload).filter(([field, value]) => value !== originalPayload[field]))

function BoardMemberDialog({ boardMember, onSaved, onClose }) {
  const [formValues, setFormValues] = useState(
    boardMember ? toBoardMemberFormValues(boardMember) : EMPTY_BOARD_MEMBER_FORM,
  )
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormValues((currentValues) => ({ ...currentValues, [name]: value }))
  }

  const saveBoardMember = (payload) => {
    if (!boardMember) return createBoardMember(payload)
    const originalPayload = buildBoardMemberPayload(toBoardMemberFormValues(boardMember))
    return updateBoardMember(boardMember.id, pickChangedFields(payload, originalPayload))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateBoardMemberForm(formValues)
    setFieldErrors(validationErrors)
    setSubmitError('')
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await saveBoardMember(buildBoardMemberPayload(formValues))
      onSaved()
    } catch (error) {
      setSubmitError(error.message)
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID} fullWidth maxWidth="sm">
      <Box component="form" noValidate onSubmit={handleSubmit}>
        <DialogTitle id={DIALOG_TITLE_ID}>{boardMember ? 'Editar consejero' : 'Añadir consejero'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2.5, [`.${dialogTitleClasses.root} + &`]: { pt: 1 } }}>
          {submitError && <Alert severity="error">{submitError}</Alert>}
          {BOARD_MEMBER_FIELDS.map(({ name, label, type, required }) => (
            <TextField
              key={name}
              id={`board-member-${name}`}
              name={name}
              label={label}
              type={type}
              required={required}
              value={formValues[name]}
              onChange={handleChange}
              error={Boolean(fieldErrors[name])}
              helperText={fieldErrors[name]}
              slotProps={type ? { inputLabel: { shrink: true } } : undefined}
              fullWidth
            />
          ))}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {boardMember ? 'Guardar cambios' : 'Añadir consejero'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}

export default BoardMemberDialog
