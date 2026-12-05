import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, CheckCircle, XCircle, Clock, Plus, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { loanAPI } from '../../services/api'
import KpiCard from '../../components/ui/KpiCard'
import DataTable from '../../components/ui/DataTable'
import { CardSkeleton, PageSkeleton } from '../../components/ui/LoadingSkeleton'
import MonthlyBarChart from '../../components/charts/MonthlyBarChart'
import StatusPieChart from '../../components/charts/StatusPieChart'
import { formatCurrency, formatDate, getStatusBadgeClass, getStatusLabel } from '../../utils/helpers'

export default function UserDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const res = await loanAPI.dashboardStats()
      setStats(res.data)
    } catch (err) {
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
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <span className={getStatusBadgeClass(r.status)}>{getStatusLabel(r.status)}</span>,
    },
    { header: 'Date', accessor: 'login_date', render: (r) => formatDate(r.login_date || r.created_at) },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Overview of your loan activities</p>
        </div>
        <button onClick={() => navigate('/user/loans/new')} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> New Loan
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard title="Total Loans" value={stats?.total_loans || 0} icon={FileText} color="blue" />
        <KpiCard title="Approved" value={stats?.approved || 0} icon={CheckCircle} color="green" />
        <KpiCard title="Pending" value={stats?.pending || 0} icon={Clock} color="orange" />
        <KpiCard title="Rejected" value={stats?.rejected || 0} icon={XCircle} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Breakdown</h3>
          <StatusPieChart data={stats?.status_breakdown} />
        </div>
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Trend</h3>
          <MonthlyBarChart data={stats?.monthly_stats} />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Recent Loans</h3>
          <button onClick={() => navigate('/user/loans')} className="text-sm text-orange-500 hover:text-orange-600 font-medium">
            View All
          </button>
        </div>
        <DataTable
          columns={columns}
          data={stats?.recent_loans}
          pageSize={5}
          onRowClick={(row) => navigate(`/user/loans/${row.s_no}`)}
        />
      </div>
    </div>
  )
}
