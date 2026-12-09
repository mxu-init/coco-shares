import { Box, CircularProgress, Container, Typography } from '@mui/material'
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

  return (
    <Container maxWidth="lg" sx={{ py: 6 }}>
      <Typography variant="h1">Inicio</Typography>
    </Container>
  )
}

export default Home
