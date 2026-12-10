import { Box } from '@mui/material'

const MIN_VISIBLE_PERCENTAGE = 1

function ShareholderShareBar({ percentage, sx }) {
  const visiblePercentage = Math.max(Number(percentage), MIN_VISIBLE_PERCENTAGE)

  return (
    <Box aria-hidden="true" sx={{ height: 6, borderRadius: 0.5, bgcolor: 'grey.50', overflow: 'hidden', ...sx }}>
      <Box sx={{ width: `${visiblePercentage}%`, height: '100%', borderRadius: 0.5, bgcolor: 'primary.main' }} />
    </Box>
  )
}

export default ShareholderShareBar
