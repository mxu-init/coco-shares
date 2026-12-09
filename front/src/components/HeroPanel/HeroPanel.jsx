import { Box } from '@mui/material'

function HeroPanel({ label, children }) {
  return (
    <Box
      component="section"
      aria-label={label}
      sx={{
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        mx: { xs: -2, sm: 0 },
        mt: { xs: -3, sm: 0 },
        borderRadius: { xs: 0, sm: 2 },
        p: { xs: 3, sm: 4, md: 5 },
        display: 'grid',
        gap: { xs: 2.5, md: 4 },
        gridTemplateColumns: { md: 'minmax(0, 1.3fr) minmax(0, 1fr)' },
        alignItems: 'center',
      }}
    >
      {children}
    </Box>
  )
}

export default HeroPanel
