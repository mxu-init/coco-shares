import ArrowForward from '@mui/icons-material/ArrowForward'
import { Box, CardActionArea, Chip, Paper, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'

const LINK_ICON_SIZE = 40

function QuickLinkCard({ link }) {
  const { icon: Icon, title, description, path, status } = link

  return (
    <Paper variant="outlined" sx={{ borderRadius: 1.5, overflow: 'hidden' }}>
      <CardActionArea
        component={RouterLink}
        to={path}
        sx={{ p: 2, height: '100%', display: 'grid', gap: 1.5, alignContent: 'start' }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box
            aria-hidden="true"
            sx={{
              width: LINK_ICON_SIZE,
              height: LINK_ICON_SIZE,
              borderRadius: 1,
              bgcolor: 'primary.light',
              color: 'primary.main',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Icon />
          </Box>
          {status && <Chip icon={<status.Icon />} label={status.label} color={status.color} size="small" />}
        </Box>
        <Typography variant="subtitle1" component="h3">
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
        <Typography
          variant="subtitle2"
          component="span"
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'primary.main' }}
        >
          Ver
          <ArrowForward fontSize="small" aria-hidden="true" />
        </Typography>
      </CardActionArea>
    </Paper>
  )
}

function QuickLinks({ links }) {
  return (
    <Box component="section" sx={{ display: 'grid', gap: 2 }}>
      <Typography variant="h3" component="h2">
        Accesos
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        }}
      >
        {links.map((link) => (
          <QuickLinkCard key={link.title} link={link} />
        ))}
      </Box>
    </Box>
  )
}

export default QuickLinks
