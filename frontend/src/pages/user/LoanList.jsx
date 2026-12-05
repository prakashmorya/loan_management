import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Eye, Edit3, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { loanAPI } from '../../services/api'
import DataTable from '../../components/ui/DataTable'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import { formatCurrency, formatDate, getStatusBadgeClass, getStatusLabel } from '../../utils/helpers'

export default function LoanList() {
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteId, setDeleteId] = useState(null)
  const navigate = useNavigate()

  useEffect(() => { fetchLoans() }, [])

  const fetchLoans = async () => {
    try {
      const res = await loanAPI.list()
      setLoans(res.data.results)
    } catch {
      toast.error('Failed to load loans')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    try {
      await loanAPI.delete(deleteId)
      toast.success('Loan deleted successfully')
      setLoans((prev) => prev.filter((l) => l.s_no !== deleteId))
    } catch {
      toast.error('Failed to delete loan')
    }
    setDeleteId(null)
  }

  const columns = [
    { header: 'S.No', accessor: 's_no' },
    { header: 'Customer', accessor: 'customer_name' },
    { header: 'Bank/NBFC', accessor: 'bank_name' },
    { header: 'Loan Type', accessor: 'loan_type' },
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
          <h1 className="text-2xl font-bold text-gray-900">My Loans</h1>
          <p className="text-gray-500 mt-1">Manage your loan applications</p>
        </div>
        <button onClick={() => navigate('/user/loans/new')} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add New Loan
        </button>
      </div>

      <DataTable
        columns={columns}
        data={loans}
        loading={loading}
        pageSize={10}
        searchPlaceholder="Search by customer, bank, location..."
        onRowClick={(row) => navigate(`/user/loans/${row.s_no}`)}
        actions={(row) => (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); navigate(`/user/loans/${row.s_no}`) }}
              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="View"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); navigate(`/user/loans/${row.s_no}/edit`) }}
              className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
              title="Edit"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setDeleteId(row.s_no) }}
              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      />

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Loan Application"
        message="Are you sure you want to delete this loan? This action cannot be undone."
        confirmText="Delete"
        danger
      />
    </div>
  )
}
