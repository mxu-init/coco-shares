import { Paper, Typography } from '@mui/material'
import ShareholderFigures from '../ShareholderFigures/ShareholderFigures'

function ShareholderTotalCard({ totals }) {
  return (
    <Paper component="article" elevation={0} sx={{ display: 'grid', gap: 1.5, p: 2, bgcolor: 'primary.light' }}>
      <Typography variant="subtitle1" component="h3">
        Total
      </Typography>
      <ShareholderFigures
        sharesCount={totals.sharesCount}
        sharesPercentage={totals.sharesPercentage}
        shareCapital={totals.shareCapital}
      />
    </Paper>
  )
}

export default ShareholderTotalCard
