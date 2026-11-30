import { Box, Paper, Typography } from '@mui/material'
import ScheduleOutlined from '@mui/icons-material/ScheduleOutlined'

function ComingSoonSection({ title }) {
  return (
    <Box component="section" sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h3" component="h2">
        {title}
      </Typography>
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 5 }, display: 'grid', justifyItems: 'center', gap: 1, textAlign: 'center' }}>
        <ScheduleOutlined color="primary" sx={{ fontSize: 40 }} />
        <Typography variant="body1" color="text.secondary">
          Esta sección estará disponible próximamente.
        </Typography>
      </Paper>
    </Box>
  )
}

export default ComingSoonSection
