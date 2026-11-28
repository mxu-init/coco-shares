import { Link as RouterLink } from 'react-router-dom'
import { Button } from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'

function BackButton({ to, label }) {
  return (
    <Button component={RouterLink} to={to} startIcon={<ArrowBack />} sx={{ mb: 2 }}>
      {label}
    </Button>
  )
}

export default BackButton
