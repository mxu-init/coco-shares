import './App.css'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout/Layout'
import MeetingDetail from './pages/meetings/MeetingDetail'
import MeetingsHistory from './pages/meetings/MeetingsHistory'
import Meetings from './pages/meetings/Meetings'
import MeetingsLayout from './pages/meetings/MeetingsLayout'
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute'
import { useCurrentUser } from './hooks/useCurrentUser'
import Activate from './pages/activate/Activate'
import Audits from './pages/audits/Audits'
import { AUDITS_PATH } from './pages/audits/auditsConfig'
import Board from './pages/board/Board'
import { BOARD_PATH } from './pages/board/boardConfig'
import Home from './pages/home/Home'
import Login from './pages/login/Login'
import AccessDenied from './pages/accessdenied/AccessDenied'
import Management from './pages/management/Management'
import ManagementMeetings from './pages/management/Meetings'
import EditableTexts from './pages/management/EditableTexts'
import NewMeeting from './pages/meetings/NewMeeting'
import EditMeeting from './pages/meetings/EditMeeting'
import {
  EDIT_MEETING_PATH,
  MEETINGS_PATH,
  MEETING_DETAIL_PATH,
  MEETING_HISTORY_PATH,
  NEW_MEETING_PATH,
} from './pages/meetings/meetingConfig'
import { MEETINGS_MANAGEMENT_PATH, TEXTS_MANAGEMENT_PATH } from './pages/management/managementSections'
import NotFound from './pages/notfound/NotFound'
import Profile from './pages/profile/Profile'
import Shareholders from './pages/shareholders/Shareholders'
import Users from './pages/users/Users'
import UserDetail from './pages/users/UserDetail'
import NewUser from './pages/users/NewUser'
import EditUser from './pages/users/EditUser'
import { NEW_USER_PATH, USERS_ROUTE } from './pages/users/userConfig'
import { MANAGEMENT_ROUTE } from './appRoutes'
import { ADMIN_ROLES, ALL_ROLES, MANAGEMENT_ROLES } from './userRoles'

function App() {
  const { currentUser, isLoadingUser, updateCurrentUser } = useCurrentUser()

  return (
    <Routes>
      <Route element={<Layout user={currentUser} />}>
        <Route path="/" element={<Home currentUser={currentUser} isLoadingUser={isLoadingUser} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/activate" element={<Activate />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route
          element={
            <ProtectedRoute currentUser={currentUser} isLoadingUser={isLoadingUser} allowedRoles={ALL_ROLES} />
          }
        >
          <Route path={MEETINGS_PATH} element={<MeetingsLayout />}>
            <Route index element={<Meetings currentUser={currentUser} />} />
            <Route path={MEETING_HISTORY_PATH} element={<MeetingsHistory currentUser={currentUser} />} />
          </Route>
          <Route path={MEETING_DETAIL_PATH} element={<MeetingDetail currentUser={currentUser} />} />
          <Route path="/shareholders" element={<Shareholders />} />
          <Route path={BOARD_PATH} element={<Board currentUser={currentUser} />} />
          <Route path={AUDITS_PATH} element={<Audits currentUser={currentUser} />} />
          <Route
            path="/profile"
            element={<Profile currentUser={currentUser} onProfileUpdated={updateCurrentUser} />}
          />
        </Route>
        <Route
          element={
            <ProtectedRoute currentUser={currentUser} isLoadingUser={isLoadingUser} allowedRoles={MANAGEMENT_ROLES} />
          }
        >
          <Route path={MANAGEMENT_ROUTE} element={<Management currentUser={currentUser} />}>
            <Route index element={<Navigate to={MEETINGS_MANAGEMENT_PATH} replace />} />
            <Route path={MEETINGS_MANAGEMENT_PATH} element={<ManagementMeetings />} />
            <Route path={NEW_MEETING_PATH} element={<NewMeeting />} />
            <Route path={EDIT_MEETING_PATH} element={<EditMeeting />} />
            <Route path={TEXTS_MANAGEMENT_PATH} element={<EditableTexts />} />
            <Route
              element={
                <ProtectedRoute currentUser={currentUser} isLoadingUser={isLoadingUser} allowedRoles={ADMIN_ROLES} />
              }
            >
              <Route path={USERS_ROUTE} element={<Users />} />
              <Route path={NEW_USER_PATH} element={<NewUser />} />
              <Route path={`${USERS_ROUTE}/:userId`} element={<UserDetail />} />
              <Route path={`${USERS_ROUTE}/:userId/edit`} element={<EditUser />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default App
