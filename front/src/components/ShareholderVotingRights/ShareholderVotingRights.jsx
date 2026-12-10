import { Box, Paper, Typography } from '@mui/material'
import { formatSharesCount } from '../ShareholderList/shareholderFormatters'
import { COMPANY_LEGAL_NAME } from '../../company'

function ShareholderVotingRights({ sharesCount }) {
  const formattedSharesCount = formatSharesCount(sharesCount)

  return (
    <Box component="section" sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h2">Total de participaciones y derechos de voto</Typography>
      <Paper elevation={1} sx={{ p: 3 }}>
        <Typography variant="body1">
          El capital social de {COMPANY_LEGAL_NAME} está representado por un total de{' '}
          <strong>{formattedSharesCount} acciones</strong> ({formattedSharesCount} derechos de voto). Cada
          acción presente o representada en la Junta General de Accionistas dará derecho a un voto.
        </Typography>
      </Paper>
    </Box>
  )
}

export default ShareholderVotingRights
