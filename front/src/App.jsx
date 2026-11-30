import './App.css'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute'
import { useCurrentUser } from './hooks/useCurrentUser'
import Activate from './pages/activate/Activate'
import Home from './pages/home/Home'
import Login from './pages/login/Login'
import AccessDenied from './pages/accessdenied/AccessDenied'
import NotFound from './pages/notfound/NotFound'
import Profile from './pages/profile/Profile'
import Shareholders from './pages/shareholders/Shareholders'
import Users from './pages/users/Users'
import UserDetail from './pages/users/UserDetail'
import NewUser from './pages/users/NewUser'
import EditUser from './pages/users/EditUser'
import { ADMIN_ROLES, ALL_ROLES } from './userRoles'

function App() {
  const { currentUser, isLoadingUser, updateCurrentUser } = useCurrentUser()

  return (
    <Routes>
      <Route element={<Layout user={currentUser} />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/activate" element={<Activate />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route
          element={
            <ProtectedRoute currentUser={currentUser} isLoadingUser={isLoadingUser} allowedRoles={ALL_ROLES} />
          }
        >
          <Route path="/shareholders" element={<Shareholders />} />
          <Route
            path="/profile"
            element={<Profile currentUser={currentUser} onProfileUpdated={updateCurrentUser} />}
          />
        </Route>
        <Route
          element={
            <ProtectedRoute currentUser={currentUser} isLoadingUser={isLoadingUser} allowedRoles={ADMIN_ROLES} />
          }
        >
          <Route path="/users/new" element={<NewUser />} />
          <Route path="/management/users/:userId/edit" element={<EditUser />} />
        </Route>
        <Route
          element={
            <ProtectedRoute currentUser={currentUser} isLoadingUser={isLoadingUser} allowedRoles={ADMIN_ROLES} />
          }
        >
          <Route path="/management/users" element={<Users />} />
          <Route path="/management/users/:userId" element={<UserDetail />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
