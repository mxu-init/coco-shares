import { Box, Typography } from '@mui/material'
import {
  formatShareCapital,
  formatSharesCount,
  formatSharesPercentage,
} from '../ShareholderList/shareholderFormatters'

function ShareholderFigure({ label, value }) {
  return (
    <Box sx={{ display: 'grid', gap: 0.25 }}>
      <Typography variant="caption" component="dt" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="subtitle1"
        component="dd"
        sx={{ m: 0, fontVariantNumeric: 'tabular-nums' }}
      >
        {value}
      </Typography>
    </Box>
  )
}

function ShareholderFigures({ sharesCount, sharesPercentage, shareCapital }) {
  return (
    <Box
      component="dl"
      sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}
    >
      <ShareholderFigure label="Nº de acciones" value={formatSharesCount(sharesCount)} />
      <ShareholderFigure label="% de acciones" value={formatSharesPercentage(sharesPercentage)} />
      <ShareholderFigure label="Capital social" value={formatShareCapital(shareCapital)} />
    </Box>
  )
}

export default ShareholderFigures
