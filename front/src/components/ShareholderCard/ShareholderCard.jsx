import { Box, Paper, Typography } from '@mui/material'
import ShareholderFigures from '../ShareholderFigures/ShareholderFigures'
import ShareholderShareBar from '../ShareholderShareBar/ShareholderShareBar'
import { getFullName } from '../../userDetails'

function ShareholderCard({ shareholder }) {
  return (
    <Paper component="article" elevation={1} sx={{ display: 'grid', gap: 1.5, p: 2 }}>
      <Box sx={{ display: 'grid', gap: 0.25 }}>
        <Typography variant="subtitle1" component="h3">
          {getFullName(shareholder)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {shareholder.representative_name
            ? `Representante: ${shareholder.representative_name}`
            : 'Sin representante'}
        </Typography>
      </Box>
      <ShareholderFigures
        sharesCount={shareholder.shares_count}
        sharesPercentage={shareholder.shares_percentage}
        shareCapital={shareholder.share_capital}
      />
      <ShareholderShareBar percentage={shareholder.shares_percentage} />
    </Paper>
  )
}

export default ShareholderCard
