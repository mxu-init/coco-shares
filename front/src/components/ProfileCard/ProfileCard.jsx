import PersonOutlined from '@mui/icons-material/PersonOutlined'
import { Box, Chip, Paper, Typography } from '@mui/material'

function ProfileCard({ title, roleLabel, children }) {
  return (
    <Paper component="section" elevation={1} sx={{ p: 3, display: 'grid', gap: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h4" component="h2">
          {title}
        </Typography>
        {roleLabel && (
          <Chip
            size="small"
            icon={<PersonOutlined />}
            label={roleLabel}
            sx={{ bgcolor: 'primary.light', color: 'primary.main', '& .MuiChip-icon': { color: 'primary.main' } }}
          />
        )}
      </Box>
      {children}
    </Paper>
  )
}

export default ProfileCard
