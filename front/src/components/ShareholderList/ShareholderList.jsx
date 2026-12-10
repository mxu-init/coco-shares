import { Box, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import ShareholderCard from '../ShareholderCard/ShareholderCard'
import ShareholderTable from '../ShareholderTable/ShareholderTable'
import ShareholderTotalCard from '../ShareholderTotalCard/ShareholderTotalCard'

function ShareholderList({ shareholders, totals }) {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))

  if (isDesktop) return <ShareholderTable shareholders={shareholders} totals={totals} />

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {shareholders.map((shareholder) => (
        <ShareholderCard key={shareholder.id} shareholder={shareholder} />
      ))}
      <ShareholderTotalCard totals={totals} />
    </Box>
  )
}

export default ShareholderList
