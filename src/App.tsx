import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from './app/AppShell'
import { useAuth } from './contexts/AuthContext'
import { ClientPage } from './pages/ClientPage'
import { ClientsPage } from './pages/ClientsPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'

function Protected() {
  const { session, checking } = useAuth()
  const location = useLocation()
  if (checking) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your session…</div>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }}/>
  return <AppShell><Outlet/></AppShell>
}

export default function App() {
  return <Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route element={<Protected/>}>
      <Route path="/" element={<HomePage/>}/>
      <Route path="/clients" element={<ClientsPage/>}/>
      <Route path="/clients/:journeyId" element={<ClientPage/>}/>
    </Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>
}
