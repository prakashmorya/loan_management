import { Outlet } from 'react-router-dom'
import { CalendarDays } from 'lucide-react'
import Sidebar from './Sidebar'
import ThemeToggle from '../ui/ThemeToggle'

export default function DashboardLayout() {
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-dark-950">
      <Sidebar />
      <main className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-gray-200/80 bg-white/80 px-4 pl-16 backdrop-blur-md dark:border-white/10 dark:bg-dark-900/80 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-slate-400">
            <CalendarDays className="h-4 w-4 text-orange-500" />
            <span className="hidden sm:inline">{today}</span>
          </div>
          <ThemeToggle />
        </header>

        <div className="mx-auto max-w-7xl p-4 pt-6 fade-in lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
