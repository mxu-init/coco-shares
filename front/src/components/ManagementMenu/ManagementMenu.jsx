import { Box, ButtonBase } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'

const MENU_ITEM_MIN_HEIGHT = 64

function ManagementMenu({ sections, activeSection }) {
  return (
    <Box
      component="nav"
      aria-label="Secciones de gestión"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        gap: 1.5,
        '& > :last-child:nth-of-type(odd)': { gridColumn: { xs: '1 / -1', md: 'auto' } },
      }}
    >
      {sections.map((section) => {
        const isActive = section === activeSection
        const Icon = section.icon

        return (
          <ButtonBase
            key={section.path}
            component={RouterLink}
            to={section.path}
            aria-current={isActive ? 'page' : undefined}
            sx={{
              justifyContent: 'flex-start',
              gap: 1.5,
              p: 1.5,
              minHeight: MENU_ITEM_MIN_HEIGHT,
              borderRadius: 1,
              typography: 'subtitle2',
              textAlign: 'left',
              bgcolor: isActive ? 'primary.light' : 'background.paper',
              color: isActive ? 'primary.main' : 'text.primary',
              boxShadow: isActive ? 'none' : 1,
            }}
          >
            <Icon />
            {section.label}
          </ButtonBase>
        )
      })}
    </Box>
  )
}

export default ManagementMenu
