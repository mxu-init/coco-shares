import EditOutlined from '@mui/icons-material/EditOutlined'
import { IconButton, Tooltip } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { getEditTextPath } from '../../pages/management/editableTextsConfig'

const EDIT_TEXT_TOOLTIP = 'Editar este texto'

function EditTextLink({ pageKey, textName }) {
  return (
    <Tooltip title={EDIT_TEXT_TOOLTIP}>
      <IconButton component={RouterLink} to={getEditTextPath(pageKey)} aria-label={`Editar «${textName}»`} size="small">
        <EditOutlined fontSize="small" />
      </IconButton>
    </Tooltip>
  )
}

export default EditTextLink
