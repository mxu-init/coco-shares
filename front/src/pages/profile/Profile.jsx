import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Button, Container } from '@mui/material'
import EditOutlined from '@mui/icons-material/EditOutlined'
import Logout from '@mui/icons-material/Logout'
import PageHeader from '../../components/PageHeader/PageHeader'
import ProfileDetails from '../../components/ProfileDetails/ProfileDetails'
import ProfileForm from '../../components/ProfileForm/ProfileForm'
import { logout } from '../../services/authService'

const LOGIN_PATH = '/login'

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
        <PageHeader overline="Perfil" title="Mi perfil" />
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
