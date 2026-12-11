export const RECEIVED_FORMS_ACTIONS = { UNPUBLISH: 'unpublish', DELETE: 'delete' }

const SINGLE_FORM = 1

const buildUnpublishText = (count) =>
  count === SINGLE_FORM
    ? 'Esta junta ya tiene 1 boletín de representación recibido. Se conservará.'
    : `Esta junta ya tiene ${count} boletines de representación recibidos. Se conservarán.`

const buildDeleteText = (count) =>
  count === SINGLE_FORM
    ? 'Se borrará también el registro de 1 boletín de representación recibido.'
    : `Se borrarán también los registros de ${count} boletines de representación recibidos.`

export const RECEIVED_FORMS_TEXT_BUILDERS = {
  [RECEIVED_FORMS_ACTIONS.UNPUBLISH]: buildUnpublishText,
  [RECEIVED_FORMS_ACTIONS.DELETE]: buildDeleteText,
}
