import { Box, Typography } from '@mui/material'

const SCROLL_MARGIN_TOP = { xs: 72, md: 80 }

function MeetingSection({ id, title, action, children }) {
  return (
    <Box id={id} component="section" sx={{ display: 'grid', gap: 2, scrollMarginTop: SCROLL_MARGIN_TOP }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
        <Typography variant="h4" component="h3">
          {title}
        </Typography>
        {action}
      </Box>
      {children}
    </Box>
  )
}

export default MeetingSection
