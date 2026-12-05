import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, Filter, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { loanAPI, userAPI, institutionAPI, reportAPI } from '../../services/api'
import DataTable from '../../components/ui/DataTable'
import { formatCurrency, formatDate, getStatusBadgeClass, getStatusLabel, downloadBlob } from '../../utils/helpers'

export default function LoanManagement() {
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState([])
  const [institutions, setInstitutions] = useState([])
  const [filters, setFilters] = useState({ status: '', created_by: '', bank_nbfc: '' })
  const [showFilters, setShowFilters] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    fetchLoans()
    fetchFilters()
  }, [])

  const fetchLoans = async (params = {}) => {
    setLoading(true)
    try {
      const res = await loanAPI.list(params)
      setLoans(res.data.results)
    } catch {
      toast.error('Failed to load loans')
    } finally {
      setLoading(false)
    }
  }

  const fetchFilters = async () => {
    try {
      const [uRes, iRes] = await Promise.all([
        userAPI.list({ limit: 100 }),
        institutionAPI.list({ limit: 100 }),
      ])
      setUsers(uRes.data.results)
      setInstitutions(iRes.data.results)
    } catch { /* ignore */ }
  }

  const applyFilters = () => {
    const params = {}
    if (filters.status) params.status = filters.status
    if (filters.created_by) params.created_by = filters.created_by
    if (filters.bank_nbfc) params.bank_nbfc = filters.bank_nbfc
    fetchLoans(params)
  }

  const handleExport = async (type) => {
    try {
      const res = await reportAPI.exportExcel(type)
      downloadBlob(res.data, `loans_export_${Date.now()}.xlsx`)
      toast.success('Export downloaded')
    } catch {
      toast.error('Export failed')
    }
  }

  const columns = [
    { header: 'S.No', accessor: 's_no' },
    { header: 'Customer', accessor: 'customer_name' },
    { header: 'Bank/NBFC', accessor: 'bank_name' },
    { header: 'Loan Type', accessor: 'loan_type' },
    { header: 'Amount', accessor: 'loan_amount', render: (r) => formatCurrency(r.loan_amount) },
    { header: 'Employee', accessor: 'created_by_name' },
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
          <h1 className="text-2xl font-bold text-gray-900">Loan Management</h1>
          <p className="text-gray-500 mt-1">View and manage all loan applications</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowFilters(!showFilters)} className="btn-outline flex items-center gap-2">
            <Filter className="h-4 w-4" /> Filters
          </button>
          <button onClick={() => handleExport('loans')} className="btn-outline flex items-center gap-2">
            <Download className="h-4 w-4" /> Export
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="card p-4 fade-in">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
              <select className="select-field text-sm" value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}>
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="in_review">In Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="disbursed">Disbursed</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Employee</label>
              <select className="select-field text-sm" value={filters.created_by} onChange={(e) => setFilters((p) => ({ ...p, created_by: e.target.value }))}>
                <option value="">All Employees</option>
                {users.filter((u) => u.role === 'employee').map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Bank/NBFC</label>
              <select className="select-field text-sm" value={filters.bank_nbfc} onChange={(e) => setFilters((p) => ({ ...p, bank_nbfc: e.target.value }))}>
                <option value="">All Institutions</option>
                {institutions.map((i) => (
                  <option key={i.id} value={i.id}>{i.institution_name}</option>
                ))}
              </select>
            </div>
          </div>
          <button onClick={applyFilters} className="btn-primary mt-3 text-sm">Apply Filters</button>
        </div>
      )}

      <DataTable
        columns={columns}
        data={loans}
        loading={loading}
        pageSize={15}
        searchPlaceholder="Search by customer, bank, location, employee..."
        onRowClick={(row) => navigate(`/admin/loans/${row.s_no}`)}
        actions={(row) => (
          <button onClick={() => navigate(`/admin/loans/${row.s_no}`)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
            <Eye className="h-4 w-4" />
          </button>
        )}
      />
    </div>
  )
}
