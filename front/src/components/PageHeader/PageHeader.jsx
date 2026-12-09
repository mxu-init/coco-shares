import { Box, Typography } from '@mui/material'

const BRAND_BAR_WIDTH = 4
const BRAND_BAR_INSET = 4
const BRAND_BAR_GAP_SPACING = 1.5

function PageHeader({ overline, title, isInverse = false }) {
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="overline" component="p" sx={{ color: isInverse ? 'grey.100' : 'text.secondary' }}>
        {overline}
      </Typography>
      <Typography
        variant="h1"
        sx={{
          ...(isInverse && { color: 'inherit' }),
          position: 'relative',
          pl: (theme) => `calc(${BRAND_BAR_WIDTH}px + ${theme.spacing(BRAND_BAR_GAP_SPACING)})`,
          '&::before': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: BRAND_BAR_INSET,
            bottom: BRAND_BAR_INSET,
            width: BRAND_BAR_WIDTH,
            bgcolor: 'secondary.main',
          },
        }}
      >
        {title}
      </Typography>
    </Box>
  )
}

export default PageHeader
