import { Navigate, Route, Routes } from 'react-router-dom'
import { ListChecks, Home, Timer, FileClock, FolderOpen, UserRound, LayoutDashboard, Clock3, Inbox, Users, Wallet, BriefcaseBusiness, CalendarRange } from 'lucide-react'
import { useApp } from './store/AppStore'
import AppShell from './layout/AppShell'
import Login from './pages/Login'
import WorkerHome from './pages/worker/Home'
import WorkerShift from './pages/worker/Shift'
import WorkerRequests from './pages/worker/Requests'
import WorkerDocuments from './pages/worker/Documents'
import WorkerProfile from './pages/worker/Profile'
import WorkerActivities from './pages/worker/Activities'
import AdminActivities from './pages/admin/Activities'
import AdminDashboard from './pages/admin/Dashboard'
import AdminAttendance from './pages/admin/Attendance'
import AdminApprovals from './pages/admin/Approvals'
import AdminHR from './pages/admin/HR'
import AdminFinance from './pages/admin/Finance'
import AdminEmployees from './pages/admin/Employees'
import AdminEmployeeDetail from './pages/admin/EmployeeDetail'
import AdminSchedules from './pages/admin/Schedules'

function Guard({ role, children }) {
  const { session, me } = useApp()
  if (!session || !me) return <Navigate to="/login" replace />
  if (session.role !== role) return <Navigate to={session.role === 'admin' ? '/admin' : '/app'} replace />
  return children
}

export default function App() {
  const { session, state } = useApp()
  const pendingReq = state.requests.filter((q) => q.status === 'pendiente').length
  const pendingDocs = state.documents.filter((d) => d.status === 'pendiente').length

  const workerNav = [
    { to: '/app', end: true, label: 'Inicio', icon: Home },
    { to: '/app/turno', label: 'Mi turno', short: 'Turno', icon: Timer },
    { to: '/app/actividades', label: 'Actividades', short: 'Actividad', icon: ListChecks },
    { to: '/app/solicitudes', label: 'Solicitudes', icon: FileClock },
    { to: '/app/documentos', label: 'Documentos', short: 'Docs', icon: FolderOpen },
    { to: '/app/perfil', label: 'Mi perfil', icon: UserRound },
  ]
  const adminNav = [
    { to: '/admin', end: true, label: 'Resumen', icon: LayoutDashboard },
    { to: '/admin/asistencia', label: 'Asistencia', icon: Clock3 },
    { to: '/admin/aprobaciones', label: 'Aprobaciones', short: 'Aprobar', icon: Inbox, badge: pendingReq },
    { to: '/admin/actividades', label: 'Actividades', short: 'Actividad', icon: ListChecks },
    { to: '/admin/finanzas', label: 'Financiero', short: 'Finanzas', icon: Wallet },
    { to: '/admin/talento', label: 'Talento Humano', icon: BriefcaseBusiness, badge: pendingDocs },
    { to: '/admin/empleados', label: 'Empleados', icon: Users },
    { to: '/admin/horarios', label: 'Horarios', icon: CalendarRange },
  ]

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<Guard role="worker"><AppShell nav={workerNav} role="worker" /></Guard>}>
        <Route index element={<WorkerHome />} />
        <Route path="turno" element={<WorkerShift />} />
        <Route path="actividades" element={<WorkerActivities />} />
        <Route path="solicitudes" element={<WorkerRequests />} />
        <Route path="documentos" element={<WorkerDocuments />} />
        <Route path="perfil" element={<WorkerProfile />} />
      </Route>
      <Route path="/admin" element={<Guard role="admin"><AppShell nav={adminNav} role="admin" /></Guard>}>
        <Route index element={<AdminDashboard />} />
        <Route path="asistencia" element={<AdminAttendance />} />
        <Route path="aprobaciones" element={<AdminApprovals />} />
        <Route path="actividades" element={<AdminActivities />} />
        <Route path="talento" element={<AdminHR />} />
        <Route path="finanzas" element={<AdminFinance />} />
        <Route path="empleados" element={<AdminEmployees />} />
        <Route path="empleados/:id" element={<AdminEmployeeDetail />} />
        <Route path="horarios" element={<AdminSchedules />} />
      </Route>
      <Route path="*" element={<Navigate to={session ? (session.role === 'admin' ? '/admin' : '/app') : '/login'} replace />} />
    </Routes>
  )
}
