import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined'
import ErrorOutlined from '@mui/icons-material/ErrorOutlined'
import EventBusyOutlined from '@mui/icons-material/EventBusyOutlined'
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined'
import UploadFileOutlined from '@mui/icons-material/UploadFileOutlined'
import { REPRESENTATION_FORM_STATES } from './representationFormStatus'

export const REPRESENTATION_FORM_CHIPS = {
  [REPRESENTATION_FORM_STATES.PENDING]: { label: 'Pendiente', color: 'warning', Icon: ScheduleOutlined },
  [REPRESENTATION_FORM_STATES.SELECTED]: { label: 'Listo para enviar', color: 'info', Icon: UploadFileOutlined },
  [REPRESENTATION_FORM_STATES.SENT]: { label: 'Enviado', color: 'success', Icon: CheckCircleOutlined },
  [REPRESENTATION_FORM_STATES.FAILED]: { label: 'Error en el envío', color: 'error', Icon: ErrorOutlined },
  [REPRESENTATION_FORM_STATES.CLOSED]: { label: 'Plazo cerrado', color: 'default', Icon: EventBusyOutlined },
}
