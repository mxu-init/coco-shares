import { Tab, Tabs } from '@mui/material'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import { MEETINGS_PATH, MEETING_HISTORY_PATH } from '../../pages/meetings/meetingConfig'

const ACTIVE_INDICATOR_HEIGHT = 3
const TAB_MIN_HEIGHT = 48

const MEETINGS_TABS = [
  { label: 'Junta actual', path: MEETINGS_PATH },
  { label: 'Histórico de juntas', path: MEETING_HISTORY_PATH },
]

const findActiveTabPath = (pathname) =>
  MEETINGS_TABS.find((tab) => tab.path === pathname)?.path ?? false

function MeetingsTabs() {
  const { pathname } = useLocation()

  return (
    <Tabs
      value={findActiveTabPath(pathname)}
      aria-label="Secciones de juntas"
      textColor="primary"
      indicatorColor="secondary"
      variant="fullWidth"
      sx={{
        minHeight: TAB_MIN_HEIGHT,
        borderBottom: 1,
        borderColor: 'divider',
        '& .MuiTabs-indicator': { height: ACTIVE_INDICATOR_HEIGHT, borderRadius: '2px 2px 0 0' },
        '& .MuiTab-root': { flex: { sm: '0 0 auto' }, px: { sm: 2 } },
      }}
    >
      {MEETINGS_TABS.map((tab) => (
        <Tab
          key={tab.path}
          label={tab.label}
          value={tab.path}
          component={RouterLink}
          to={tab.path}
          sx={{ minHeight: TAB_MIN_HEIGHT, fontWeight: 600, color: 'text.secondary', '&:hover': { color: 'primary.main' } }}
        />
      ))}
    </Tabs>
  )
}

export default MeetingsTabs
