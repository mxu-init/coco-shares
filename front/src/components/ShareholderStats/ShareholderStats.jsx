import { Box, Paper, Typography } from '@mui/material'
import { formatShareCapital, formatSharesCount } from '../ShareholderList/shareholderFormatters'

function ShareholderStat({ label, value }) {
  return (
    <Paper elevation={1} sx={{ p: 2, display: 'grid', gap: 0.5 }}>
      <Typography variant="caption" component="dt" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="h4"
        component="dd"
        sx={{ m: 0, fontSize: '1.5rem', lineHeight: '2rem', fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </Typography>
    </Paper>
  )
}

function ShareholderStats({ totals }) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
        gap: 1.5,
      }}
    >
      <ShareholderStat label="Capital social" value={formatShareCapital(totals.shareCapital)} />
      <ShareholderStat label="Total de acciones" value={formatSharesCount(totals.sharesCount)} />
      <ShareholderStat label="Derechos de voto" value={formatSharesCount(totals.sharesCount)} />
      <ShareholderStat label="Accionistas" value={formatSharesCount(totals.shareholdersCount)} />
    </Box>
  )
}

export default ShareholderStats
