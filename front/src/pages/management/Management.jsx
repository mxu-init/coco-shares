import { Container } from '@mui/material'
import { Outlet, useLocation } from 'react-router-dom'
import ManagementMenu from '../../components/ManagementMenu/ManagementMenu'
import PageHeader from '../../components/PageHeader/PageHeader'
import { isPathActive } from '../../components/Layout/navigationItems'
import { getManagementSections } from './managementSections'

function Management({ currentUser }) {
  const { pathname } = useLocation()
  const sections = getManagementSections(currentUser.role)
  const activeSection = sections.find((section) => isPathActive(section.path, pathname)) ?? null

  return (
    <Container
      maxWidth="lg"
      sx={{ py: { xs: 4, md: 6 }, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: { xs: 3, md: 4 } }}
    >
      <PageHeader overline="Gestión" title="Panel de gestión" />
      <ManagementMenu sections={sections} activeSection={activeSection} />
      <Outlet />
    </Container>
  )
}

export default Management
