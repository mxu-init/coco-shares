import { Box, CircularProgress } from '@mui/material'
import PrivateHome from './PrivateHome'
import PublicHome from './PublicHome'

function Home({ currentUser, isLoadingUser }) {
  if (isLoadingUser) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Comprobando su sesión" />
      </Box>
    )
  }

  if (!currentUser) return <PublicHome />
  return <PrivateHome currentUser={currentUser} />
}

export default Home
