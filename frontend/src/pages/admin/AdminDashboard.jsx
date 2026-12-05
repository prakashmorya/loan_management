import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Users, Building2, CheckCircle, XCircle, Clock, BarChart3 } from 'lucide-react'
import toast from 'react-hot-toast'
import { loanAPI } from '../../services/api'
import KpiCard from '../../components/ui/KpiCard'
import DataTable from '../../components/ui/DataTable'
import { PageSkeleton } from '../../components/ui/LoadingSkeleton'
import StatusPieChart from '../../components/charts/StatusPieChart'
import MonthlyBarChart from '../../components/charts/MonthlyBarChart'
import { formatCurrency, getStatusBadgeClass, getStatusLabel, formatDate } from '../../utils/helpers'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => { fetchStats() }, [])

  const fetchStats = async () => {
    try {
      const res = await loanAPI.dashboardStats()
      setStats(res.data)
    } catch {
      toast.error('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <PageSkeleton />

  const columns = [
    { header: 'S.No', accessor: 's_no' },
    { header: 'Customer', accessor: 'customer_name' },
    { header: 'Bank/NBFC', accessor: 'bank_name' },
    { header: 'Amount', accessor: 'loan_amount', render: (r) => formatCurrency(r.loan_amount) },
    { header: 'Created By', accessor: 'created_by_name' },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <span className={getStatusBadgeClass(r.status)}>{getStatusLabel(r.status)}</span>,
    },
    { header: 'Date', accessor: 'login_date', render: (r) => formatDate(r.login_date || r.created_at) },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500 mt-1">Complete overview of the loan management system</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Total Loans" value={stats?.total_loans || 0} icon={FileText} color="blue" />
        <KpiCard title="Total Users" value={stats?.total_users || 0} icon={Users} color="indigo" />
        <KpiCard title="Approved" value={stats?.approved || 0} icon={CheckCircle} color="green" />
        <KpiCard title="Pending Review" value={stats?.pending || 0} icon={Clock} color="orange" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <KpiCard title="In Review" value={stats?.in_review || 0} icon={BarChart3} color="purple" />
        <KpiCard title="Disbursed" value={stats?.disbursed || 0} icon={CheckCircle} color="green" />
        <KpiCard title="Rejected" value={stats?.rejected || 0} icon={XCircle} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Distribution</h3>
          <StatusPieChart data={stats?.status_breakdown} />
        </div>
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Loan Volume</h3>
          <MonthlyBarChart data={stats?.monthly_stats} />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Recent Loans</h3>
          <button onClick={() => navigate('/admin/loans')} className="text-sm text-orange-500 hover:text-orange-600 font-medium">
            View All
          </button>
        </div>
        <DataTable
          columns={columns}
          data={stats?.recent_loans}
          pageSize={5}
          onRowClick={(row) => navigate(`/admin/loans/${row.s_no}`)}
        />
      </div>
    </div>
  )
}
