import { Box, Typography } from '@mui/material'
import { getFullName, getRoleLabel } from '../Header/userDetails'
import ProfileCard from '../ProfileCard/ProfileCard'
import { FULL_ROW_SX, PROFILE_COLUMNS_SX, PROFILE_FIELDS_SX } from '../ProfileCard/profileLayout'
import { LEGAL_ENTITY } from '../ProfileForm/profileFormData'
import {
  formatShareCapital,
  formatSharesCount,
  formatSharesPercentage,
} from '../ShareholderList/shareholderFormatters'
import { PERSON_TYPE_LABELS } from '../../pages/users/userConfig'

const EMPTY_VALUE = '—'
const NO_REPRESENTATIVE = 'Sin representante'

function DetailItem({ label, value, isFullRow = false }) {
  return (
    <Box sx={isFullRow ? FULL_ROW_SX : undefined}>
      <Typography component="dt" variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography component="dd" variant="subtitle1" sx={{ m: 0, overflowWrap: 'anywhere' }}>
        {value || EMPTY_VALUE}
      </Typography>
    </Box>
  )
}

function ShareholderDetails({ shareholder }) {
  if (!shareholder) {
    return (
      <Typography variant="body2" color="text.secondary">
        No tiene ficha de accionista.
      </Typography>
    )
  }

  return (
    <Box component="dl" sx={{ ...PROFILE_FIELDS_SX, m: 0 }}>
      <DetailItem label="Nº de acciones" value={formatSharesCount(shareholder.shares_count)} />
      <DetailItem label="% de acciones" value={formatSharesPercentage(shareholder.shares_percentage)} />
      <DetailItem label="Capital social" value={formatShareCapital(shareholder.share_capital)} isFullRow />
      <DetailItem label="Representante" value={shareholder.representative_name ?? NO_REPRESENTATIVE} />
      <DetailItem label="NIF del representante" value={shareholder.representative_tax_id} />
    </Box>
  )
}

function ProfileDetails({ user }) {
  const nameLabel = user.person_type === LEGAL_ENTITY ? 'Razón social' : 'Nombre y apellidos'

  return (
    <Box sx={PROFILE_COLUMNS_SX}>
      <ProfileCard title="Datos personales" roleLabel={getRoleLabel(user.role)}>
        <Box component="dl" sx={{ ...PROFILE_FIELDS_SX, m: 0 }}>
          <DetailItem label={nameLabel} value={getFullName(user)} />
          <DetailItem label="Tipo de persona" value={PERSON_TYPE_LABELS[user.person_type]} />
          <DetailItem label="Correo electrónico" value={user.email} />
          <DetailItem label="NIF" value={user.tax_id} />
          <DetailItem label="Teléfono" value={user.phone} />
          <DetailItem label="Dirección" value={user.address} />
        </Box>
      </ProfileCard>
      <ProfileCard title="Ficha de accionista">
        <ShareholderDetails shareholder={user.shareholder} />
      </ProfileCard>
    </Box>
  )
}

export default ProfileDetails
