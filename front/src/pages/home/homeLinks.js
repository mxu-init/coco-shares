import DrawOutlined from '@mui/icons-material/DrawOutlined'
import EventOutlined from '@mui/icons-material/EventOutlined'
import GroupsOutlined from '@mui/icons-material/GroupsOutlined'
import HistoryOutlined from '@mui/icons-material/HistoryOutlined'
import { REPRESENTATION_FORM_CHIPS } from '../../components/RepresentationFormUpload/representationFormChips'
import { getRepresentationFormState } from '../../components/RepresentationFormUpload/representationFormStatus'
import { MEETING_HISTORY_PATH, MEETINGS_PATH } from '../meetings/meetingConfig'

const SHAREHOLDERS_PATH = '/shareholders'

const currentMeetingLink = {
  icon: EventOutlined,
  title: 'Junta actual',
  description: 'Convocatorias, anuncio y documentación',
  path: MEETINGS_PATH,
}

const historyLink = {
  icon: HistoryOutlined,
  title: 'Histórico de juntas',
  description: 'Juntas anteriores con su documentación',
  path: MEETING_HISTORY_PATH,
}

const shareholdersLink = {
  icon: GroupsOutlined,
  title: 'Accionariado',
  description: 'Accionistas y acciones de la sociedad',
  path: SHAREHOLDERS_PATH,
}

const buildRepresentationFormLink = (representationForm) => ({
  icon: DrawOutlined,
  title: 'Boletín de representación',
  description: 'Un boletín por junta, firmado y en PDF',
  path: MEETINGS_PATH,
  status: representationForm && REPRESENTATION_FORM_CHIPS[getRepresentationFormState(representationForm, false)],
})

export const buildHomeLinks = (representationForm) => [
  currentMeetingLink,
  buildRepresentationFormLink(representationForm),
  historyLink,
  shareholdersLink,
]

const SENT_STATUS = 'sent'

export const canStillSendForm = (representationForm) =>
  Boolean(representationForm) && representationForm.status !== SENT_STATUS && representationForm.can_submit
