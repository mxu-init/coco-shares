export const CALLS_STEP = 0
export const DATA_STEP = 1
export const DOCUMENTS_STEP = 2
export const NOTICE_EMAIL_STEP = 3
export const REVIEW_STEP = 4
export const MEETING_FORM_STEPS = ['Convocatorias', 'Datos de la junta']
export const MEETING_WIZARD_STEPS = [...MEETING_FORM_STEPS, 'Documentos', 'Correo de convocatoria', 'Revisar y publicar']
export const SAVE_AND_CONTINUE_LABEL = 'Guardar y continuar'
export const STEP_ACTIONS_SX = {
  display: 'flex',
  flexWrap: 'wrap-reverse',
  justifyContent: { xs: 'center', sm: 'flex-end' },
  gap: { xs: 1, sm: 2 },
  '& .MuiButton-contained, & .MuiButton-outlined': { flexGrow: { xs: 1, sm: 0 } },
}
