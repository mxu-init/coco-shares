import LoginOutlined from '@mui/icons-material/LoginOutlined'
import { Button, Paper, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'

const LOGIN_PATH = '/login'

function ShareholderAccessCard({ description, note }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5, display: 'grid', gap: 1.5 }}>
      <Typography variant="subtitle1" component="h2">
        Acceso de accionistas
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
      <Button
        component={RouterLink}
        to={LOGIN_PATH}
        variant="contained"
        color="secondary"
        startIcon={<LoginOutlined />}
        fullWidth
        sx={{ minHeight: 48 }}
      >
        Iniciar sesión
      </Button>
      {note && (
        <Typography variant="caption" component="p" color="text.secondary">
          {note}
        </Typography>
      )}
    </Paper>
  )
}

export default ShareholderAccessCard
