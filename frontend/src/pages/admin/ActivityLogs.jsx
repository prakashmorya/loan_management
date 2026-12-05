import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { reportAPI } from '../../services/api'
import DataTable from '../../components/ui/DataTable'
import { formatDateTime } from '../../utils/helpers'

export default function ActivityLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchLogs() }, [])

  const fetchLogs = async () => {
    try {
      const res = await reportAPI.activityLogs()
      setLogs(res.data.results)
    } catch {
      toast.error('Failed to load activity logs')
    } finally {
      setLoading(false)
    }
  }

  const actionColors = {
    create: 'bg-green-100 text-green-700',
    update: 'bg-blue-100 text-blue-700',
    delete: 'bg-red-100 text-red-700',
    login: 'bg-purple-100 text-purple-700',
    logout: 'bg-gray-100 text-gray-700',
    status_change: 'bg-orange-100 text-orange-700',
    upload: 'bg-indigo-100 text-indigo-700',
    export: 'bg-yellow-100 text-yellow-700',
  }

  const columns = [
    { header: 'User', accessor: 'user_name' },
    {
      header: 'Action',
      accessor: 'action',
      render: (r) => (
        <span className={`badge ${actionColors[r.action] || 'bg-gray-100'}`}>
          {r.action.replace('_', ' ')}
        </span>
      ),
    },
    { header: 'Module', accessor: 'model_name' },
    { header: 'Description', accessor: 'description' },
    { header: 'Date & Time', accessor: 'created_at', render: (r) => formatDateTime(r.created_at) },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Activity Logs</h1>
        <p className="text-gray-500 mt-1">Track all system activities and changes</p>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        pageSize={20}
        searchPlaceholder="Search by user, action, module..."
      />
    </div>
  )
}
