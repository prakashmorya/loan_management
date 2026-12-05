import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FileText, PlusCircle, Building2, Users,
  BarChart3, Settings, LogOut, ChevronLeft, Menu, X,
  FileSpreadsheet, Activity, UserCircle, Target, Headphones,
} from 'lucide-react'
import { useState } from 'react'
import useAuthStore from '../../store/authStore'
import ThemeToggle from '../ui/ThemeToggle'

const adminLinks = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/admin/loans', icon: FileText, label: 'All Loans' },
  { to: '/admin/leads', icon: Target, label: 'Leads' },
  { to: '/admin/telecallers', icon: Headphones, label: 'Telecallers' },
  { to: '/admin/users', icon: Users, label: 'Users' },
  { to: '/admin/institutions', icon: Building2, label: 'Banks & NBFCs' },
  { to: '/admin/reports', icon: BarChart3, label: 'Reports' },
  { to: '/admin/activity', icon: Activity, label: 'Activity Logs' },
]

const userLinks = [
  { to: '/user', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/user/loans', icon: FileText, label: 'My Loans' },
  { to: '/user/leads', icon: Target, label: 'My Leads' },
  { to: '/user/loans/new', icon: PlusCircle, label: 'Add Loan' },
  { to: '/user/reports', icon: BarChart3, label: 'Reports' },
  { to: '/user/profile', icon: UserCircle, label: 'Profile' },
]

const telecallerLinks = [
  { to: '/telecaller/leads', icon: Target, label: 'My Lead Pipeline' },
  { to: '/telecaller/reports', icon: BarChart3, label: 'Reports' },
  { to: '/telecaller/profile', icon: UserCircle, label: 'Profile' },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, logout, isAdmin } = useAuthStore()
  const links = isAdmin() ? adminLinks : user?.role === 'telecaller' ? telecallerLinks : userLinks

  const handleLogout = async () => {
    await logout()
    window.location.href = '/login'
  }

  const sidebarContent = (
    <div className={`h-full flex flex-col ${collapsed ? 'w-20' : 'w-64'} transition-all duration-300`}>
      <div className="flex items-center justify-between px-4 py-5 border-b border-gray-700/50">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
              <FileText className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-white">LoanManage</h1>
              <p className="text-[10px] text-gray-400">Management System</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex p-1.5 rounded-lg hover:bg-gray-700/50 text-gray-400 transition-colors"
        >
          <ChevronLeft className={`h-4 w-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-gray-700/50 text-gray-400"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto scrollbar-hide">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.exact}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-orange-500/10 text-orange-500 border border-orange-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/30 border border-transparent'
              }`
            }
          >
            <link.icon className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-gray-700/50">
        <div className="mb-2">
          <ThemeToggle variant="sidebar" compact={collapsed} />
        </div>
        {!collapsed && (
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white text-xs font-bold">
              {user?.name?.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="h-5 w-5 flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-40 p-2 bg-dark-900 text-white rounded-lg shadow-lg"
      >
        <Menu className="h-5 w-5" />
      </button>

      <aside className="hidden lg:flex h-screen bg-dark-900 text-white flex-shrink-0 sticky top-0 overflow-hidden">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative h-full bg-dark-900 text-white w-64">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
