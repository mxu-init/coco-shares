import { Container } from '@mui/material'
import { Outlet } from 'react-router-dom'
import MeetingsTabs from '../../components/MeetingsTabs/MeetingsTabs'
import PageHeader from '../../components/PageHeader/PageHeader'

function MeetingsLayout() {
  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 4, md: 6 }, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: { xs: 3, md: 4 } }}
    >
      <PageHeader overline="Juntas" title="Juntas de accionistas" />
      <MeetingsTabs />
      <Outlet />
    </Container>
  )
}

export default MeetingsLayout
