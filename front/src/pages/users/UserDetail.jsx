import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, Button, Chip, Divider, Paper, Stack, Typography } from '@mui/material'
import EditOutlined from '@mui/icons-material/EditOutlined'
import BackButton from '../../components/BackButton/BackButton'
import ShareholderForm from '../../components/ShareholderForm/ShareholderForm'
import UserActions from '../../components/UserActions/UserActions'
import UserLoadFeedback from '../../components/UserLoadFeedback/UserLoadFeedback'
import {
  formatExactSharesPercentage,
  formatShareCapital,
  formatSharesCount,
} from '../../components/ShareholderList/shareholderFormatters'
import { useUser } from '../../hooks/useUser'
import { LEGAL_ENTITY, PERSON_TYPE_LABELS } from '../../personTypes'
import { PENDING_PERSONAL_DATA_LABEL, getFullName } from '../../userDetails'
import { ROLE_LABELS, USERS_ROUTE, USER_PAGE_SX, formatDate, getEditUserPath } from './userConfig'

const FIELDS_GRID_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' },
  gap: 2,
}

function Field({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body1">{value || '—'}</Typography>
    </Box>
  )
}

function UserDetail() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user, errorStatus, isLoading, replaceUser } = useUser(userId)
  const [isEditingShareholder, setIsEditingShareholder] = useState(false)

  if (isLoading || errorStatus !== null) {
    return <UserLoadFeedback isLoading={isLoading} errorStatus={errorStatus} />
  }

  const { shareholder } = user
  const isLegalEntity = user.person_type === LEGAL_ENTITY

  const handleShareholderChange = (updatedShareholder) => {
    replaceUser({ ...user, shareholder: updatedShareholder })
    setIsEditingShareholder(false)
  }

  return (
    <Box sx={USER_PAGE_SX}>
      <BackButton to={USERS_ROUTE} label="Volver al listado" />

      <Paper variant="outlined" sx={{ p: { xs: 2, md: 4 } }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
              {getFullName(user)}
            </Typography>
            <Stack direction="row" spacing={1}>
              <Chip size="small" label={ROLE_LABELS[user.role] ?? user.role} />
              <Chip
                size="small"
                label={user.is_active ? 'Activo' : 'Inactivo'}
                color={user.is_active ? 'success' : 'default'}
              />
            </Stack>
          </Box>

          <UserActions
            user={user}
            editPath={getEditUserPath(user.id)}
            onUserChange={replaceUser}
            onUserDeleted={() => navigate(USERS_ROUTE)}
          />

          <Box sx={FIELDS_GRID_SX}>
            <Field label="Email" value={user.email} />
            <Field label="Teléfono" value={user.phone} />
            <Field label="NIF" value={user.tax_id ?? PENDING_PERSONAL_DATA_LABEL} />
            <Field label="Tipo de persona" value={PERSON_TYPE_LABELS[user.person_type]} />
            <Field label="Dirección" value={user.address} />
            <Field label="Alta" value={formatDate(user.created_at)} />
            <Field label="Última actualización" value={formatDate(user.updated_at)} />
          </Box>

          <Divider />

          {isEditingShareholder ? (
            <ShareholderForm
              userId={user.id}
              shareholder={shareholder}
              showForm
              canDelete={!isLegalEntity}
              requiresRepresentative={isLegalEntity}
              onCancel={() => setIsEditingShareholder(false)}
              onShareholderChange={handleShareholderChange}
            />
          ) : (
            <Box>
              <Stack
                direction="row"
                spacing={2}
                sx={{ mb: 2, alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Typography variant="h3" component="h2">
                  Ficha de accionista
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<EditOutlined />}
                  onClick={() => setIsEditingShareholder(true)}
                >
                  {shareholder ? 'Editar ficha' : 'Añadir ficha'}
                </Button>
              </Stack>
              {shareholder ? (
                <Box sx={FIELDS_GRID_SX}>
                  <Field label="Acciones" value={formatSharesCount(shareholder.shares_count)} />
                  <Field
                    label="Porcentaje de capital"
                    value={formatExactSharesPercentage(shareholder.shares_percentage)}
                  />
                  <Field label="Capital social" value={formatShareCapital(shareholder.share_capital)} />
                  <Field label="Representante" value={shareholder.representative_name} />
                  <Field label="NIF del representante" value={shareholder.representative_tax_id} />
                </Box>
              ) : (
                <Typography color="text.secondary">
                  Este usuario no tiene ficha de accionista.
                </Typography>
              )}
            </Box>
          )}
        </Stack>
      </Paper>
    </Box>
  )
}

export default UserDetail
