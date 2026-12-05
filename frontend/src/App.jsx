import { Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from './store/authStore'
import DashboardLayout from './components/layouts/DashboardLayout'
import LoginPage from './pages/auth/LoginPage'
import UserDashboard from './pages/user/UserDashboard'
import LoanList from './pages/user/LoanList'
import LoanForm from './pages/user/LoanForm'
import LoanDetail from './pages/user/LoanDetail'
import UserProfile from './pages/user/UserProfile'
import AdminDashboard from './pages/admin/AdminDashboard'
import LoanManagement from './pages/admin/LoanManagement'
import UserManagement from './pages/admin/UserManagement'
import InstitutionManagement from './pages/admin/InstitutionManagement'
import ReportsPage from './pages/admin/ReportsPage'
import ActivityLogs from './pages/admin/ActivityLogs'
import TelecallerManagement from './pages/admin/TelecallerManagement'
import LeadsPage from './pages/leads/LeadsPage'

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    if (user?.role === 'admin' || user?.role === 'super_admin') return <Navigate to="/admin" replace />
    if (user?.role === 'telecaller') return <Navigate to="/telecaller" replace />
    return <Navigate to="/user" replace />
  }
  return children
}

function PublicRoute({ children }) {
  const { isAuthenticated, user } = useAuthStore()
  if (isAuthenticated) {
    if (user?.role === 'admin' || user?.role === 'super_admin') return <Navigate to="/admin" replace />
    if (user?.role === 'telecaller') return <Navigate to="/telecaller" replace />
    return <Navigate to="/user" replace />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />

      <Route
        path="/user"
        element={
          <ProtectedRoute allowedRoles={['employee', 'admin', 'super_admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<UserDashboard />} />
        <Route path="loans" element={<LoanList />} />
        <Route path="loans/new" element={<LoanForm />} />
        <Route path="loans/:id" element={<LoanDetail />} />
        <Route path="loans/:id/edit" element={<LoanForm />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="reports" element={<ReportsPage scope="employee" />} />
        <Route path="profile" element={<UserProfile />} />
      </Route>

      <Route
        path="/telecaller"
        element={
          <ProtectedRoute allowedRoles={['telecaller']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/telecaller/leads" replace />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="reports" element={<ReportsPage scope="telecaller" />} />
        <Route path="profile" element={<UserProfile />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin', 'super_admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="loans" element={<LoanManagement />} />
        <Route path="loans/:id" element={<LoanDetail />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="telecallers" element={<TelecallerManagement />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="institutions" element={<InstitutionManagement />} />
        <Route path="reports" element={<ReportsPage scope="admin" />} />
        <Route path="activity" element={<ActivityLogs />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
