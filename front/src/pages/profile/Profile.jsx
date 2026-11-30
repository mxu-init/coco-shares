import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Button, Container, Typography } from '@mui/material'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Logout from '@mui/icons-material/Logout'
import ProfileDetails from '../../components/ProfileDetails/ProfileDetails'
import ProfileForm from '../../components/ProfileForm/ProfileForm'
import { logout } from '../../services/authService'

const LOGIN_PATH = '/login'
const BRAND_BAR_WIDTH = 4
const BRAND_BAR_INSET = 4
const BRAND_BAR_GAP_SPACING = 1.5

function PageHeader() {
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="overline" component="p" color="text.secondary">
        Perfil
      </Typography>
      <Typography
        variant="h1"
        sx={{
          position: 'relative',
          pl: (theme) => `calc(${BRAND_BAR_WIDTH}px + ${theme.spacing(BRAND_BAR_GAP_SPACING)})`,
          '&::before': {
            content: '""',
            position: 'absolute',
            left: 0,
            top: BRAND_BAR_INSET,
            bottom: BRAND_BAR_INSET,
            width: BRAND_BAR_WIDTH,
            bgcolor: 'secondary.main',
          },
        }}
      >
        Mi perfil
      </Typography>
    </Box>
  )
}

function Profile({ currentUser, onProfileUpdated }) {
  const navigate = useNavigate()
  const [isEditing, setIsEditing] = useState(false)

  const closeSession = () => {
    logout()
    navigate(LOGIN_PATH)
  }

  const saveProfile = (updatedUser) => {
    onProfileUpdated(updatedUser)
    setIsEditing(false)
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 }, display: 'grid', gap: { xs: 3, md: 4 } }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <PageHeader />
        {!isEditing && (
          <Button variant="outlined" startIcon={<EditOutlined />} onClick={() => setIsEditing(true)}>
            Editar perfil
          </Button>
        )}
      </Box>
      {isEditing ? (
        <ProfileForm user={currentUser} onSaved={saveProfile} onCancel={() => setIsEditing(false)} />
      ) : (
        <>
          <ProfileDetails user={currentUser} />
          <Box>
            <Button startIcon={<Logout />} onClick={closeSession}>
              Cerrar sesión
            </Button>
          </Box>
        </>
      )}
    </Container>
  )
}

export default Profile
