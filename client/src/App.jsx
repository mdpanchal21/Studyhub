import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import AppShell from './components/layout/AppShell'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Room from './pages/Room'
import Roadmap from './pages/Roadmap'
import Flashcards from './pages/Flashcards'
import Profile from './pages/Profile'
import JoinByLink from './pages/JoinByLink'
import Loading from './components/common/Loading'
import 'react-loading-skeleton/dist/skeleton.css'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/auth" />
  return children
}

export default function App() {
  const { user } = useAuth()

  return (
    <div className="app-shell">
      {user ? (
        <AppShell>
          <Routes>
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/roadmap" element={<ProtectedRoute><Roadmap /></ProtectedRoute>} />
            <Route path="/room/:id" element={<ProtectedRoute><Room /></ProtectedRoute>} />
            <Route path="/join/:inviteCode" element={<JoinByLink />} />
            <Route path="/flashcards" element={<ProtectedRoute><Flashcards /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          </Routes>
        </AppShell>
      ) : (
        <Routes>
          <Route path="/auth" element={user ? <Navigate to="/" /> : <Auth />} />
          <Route path="*" element={<Navigate to="/auth" />} />
        </Routes>
      )}
    </div>
  )
}
