import { useState, useEffect } from 'react'
import {
  Target, Plus, Pencil, Trash2, UserCheck, Clock, CheckCircle2,
  PhoneCall, Users, Filter,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { leadAPI, userAPI } from '../../services/api'
import useAuthStore from '../../store/authStore'
import DataTable from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FieldError from '../../components/ui/FieldError'
import { formatCurrency, formatDate, getProductLabel } from '../../utils/helpers'
import { validateEmail, validateMobile, normalizeEmail, normalizeMobile, hasErrors, firstError } from '../../utils/validators'
import {
  LEAD_STATUS_OPTIONS, LEAD_SOURCE_OPTIONS, LEAD_PRIORITY_OPTIONS,
  leadStatusLabel, leadStatusClass, leadSourceLabel, leadPriorityLabel, leadPriorityClass,
} from '../../utils/leadHelpers'

const emptyLead = {
  customer_name: '',
  mobile: '',
  email: '',
  location: '',
  product: '',
  loan_amount: '',
  source: 'call',
  priority: 'medium',
  status: 'new',
  notes: '',
}

const PRODUCT_OPTIONS = [
  { value: 'home_loan', label: 'Home Loan' },
  { value: 'personal_loan', label: 'Personal Loan' },
  { value: 'business_loan', label: 'Business Loan' },
  { value: 'car_loan', label: 'Car Loan' },
  { value: 'education_loan', label: 'Education Loan' },
  { value: 'gold_loan', label: 'Gold Loan' },
  { value: 'mortgage_loan', label: 'Mortgage Loan' },
  { value: 'other', label: 'Other' },
]

export default function LeadsPage() {
  const { user } = useAuthStore()
  const role = user?.role
  const isAdmin = role === 'admin' || role === 'super_admin'
  const isTelecaller = role === 'telecaller'
  const isEmployee = role === 'employee'
  const canCreate = isAdmin || isTelecaller

  const [leads, setLeads] = useState([])
  const [stats, setStats] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ status: '', assignment: '' })

  const [showModal, setShowModal] = useState(false)
  const [editLead, setEditLead] = useState(null)
  const [form, setForm] = useState(emptyLead)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [assignLead, setAssignLead] = useState(null)
  const [assignTo, setAssignTo] = useState('')
  const [assigning, setAssigning] = useState(false)

  const [deleteId, setDeleteId] = useState(null)

  useEffect(() => {
    fetchLeads()
    fetchStats()
    if (isAdmin) fetchEmployees()
  }, [])

  const fetchLeads = async () => {
    try {
      const res = await leadAPI.list()
      const payload = res.data
      setLeads(Array.isArray(payload) ? payload : payload.results || [])
    } catch {
      toast.error('Failed to load leads')
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const res = await leadAPI.stats()
      setStats(res.data)
    } catch {
      /* stats are optional */
    }
  }

  const fetchEmployees = async () => {
    try {
      const res = await userAPI.list({ role: 'employee', page_size: 500 })
      setEmployees(res.data.results || [])
    } catch {
      /* ignore */
    }
  }

  const refresh = () => {
    fetchLeads()
    fetchStats()
  }

  const openCreate = () => {
    setEditLead(null)
    setForm(emptyLead)
    setErrors({})
    setShowModal(true)
  }

  const openEdit = (lead) => {
    setEditLead(lead)
    setForm({
      customer_name: lead.customer_name || '',
      mobile: lead.mobile || '',
      email: lead.email || '',
      location: lead.location || '',
      product: lead.product || '',
      loan_amount: lead.loan_amount || '',
      source: lead.source || 'call',
      priority: lead.priority || 'medium',
      status: lead.status || 'new',
      notes: lead.notes || '',
    })
    setErrors({})
    setShowModal(true)
  }

  const setField = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      customer_name: form.customer_name.trim() ? '' : 'Customer name is required',
      mobile: validateMobile(form.mobile, { required: true }),
      email: validateEmail(form.email),
    }
    setErrors(next)
    if (hasErrors(next)) {
      toast.error(firstError(next))
      return
    }
    setSaving(true)
    const payload = {
      ...form,
      customer_name: form.customer_name.trim(),
      mobile: normalizeMobile(form.mobile),
      loan_amount: form.loan_amount ? parseFloat(form.loan_amount) : null,
      email: normalizeEmail(form.email) || null,
    }
    try {
      if (editLead) {
        await leadAPI.update(editLead.id, payload)
        toast.success('Lead updated')
      } else {
        await leadAPI.create(payload)
        toast.success('Lead created')
      }
      setShowModal(false)
      refresh()
    } catch (err) {
      const msg = err.response?.data?.error
        || Object.values(err.response?.data || {}).flat().join(', ')
        || 'Failed to save lead'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const openAssign = (lead) => {
    setAssignLead(lead)
    setAssignTo(lead.assigned_to || '')
  }

  const handleAssign = async () => {
    setAssigning(true)
    try {
      await leadAPI.assign(assignLead.id, { assigned_to: assignTo ? Number(assignTo) : null })
      toast.success(assignTo ? 'Lead assigned' : 'Lead unassigned')
      setAssignLead(null)
      setAssignTo('')
      refresh()
    } catch (err) {
      toast.error(err.response?.data?.assigned_to?.[0] || err.response?.data?.error || 'Failed to assign lead')
    } finally {
      setAssigning(false)
    }
  }

  const handleStatusChange = async (lead, status) => {
    try {
      await leadAPI.update(lead.id, { status })
      toast.success(`Lead marked ${leadStatusLabel(status)}`)
      refresh()
    } catch {
      toast.error('Failed to update lead status')
    }
  }

  const handleDelete = async () => {
    try {
      await leadAPI.delete(deleteId)
      toast.success('Lead deleted')
      setDeleteId(null)
      refresh()
    } catch {
      toast.error('Failed to delete lead')
    }
  }

  const visibleLeads = leads.filter((lead) => {
    if (filters.status && lead.status !== filters.status) return false
    if (filters.assignment === 'unassigned' && lead.assigned_to) return false
    if (filters.assignment === 'assigned' && !lead.assigned_to) return false
    return true
  })

  const columns = [
    { header: 'Customer', accessor: 'customer_name' },
    {
      header: 'Contact',
      accessor: 'mobile',
      render: (r) => (
        <div>
          <p className="font-medium text-gray-800">{r.mobile}</p>
          {r.email && <p className="text-xs text-gray-400">{r.email}</p>}
        </div>
      ),
    },
    {
      header: 'Loan Need',
      accessor: 'product',
      render: (r) => (
        <div>
          <p>{getProductLabel(r.product) || '-'}</p>
          {r.loan_amount && <p className="text-xs text-gray-400">{formatCurrency(r.loan_amount)}</p>}
        </div>
      ),
    },
    {
      header: 'Source',
      accessor: 'source',
      render: (r) => <span className="text-xs text-gray-500">{leadSourceLabel(r.source)}</span>,
    },
    {
      header: 'Priority',
      accessor: 'priority',
      render: (r) => <span className={leadPriorityClass(r.priority)}>{leadPriorityLabel(r.priority)}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (r) => <span className={leadStatusClass(r.status)}>{leadStatusLabel(r.status)}</span>,
    },
    {
      header: 'Assigned To',
      accessor: 'assigned_to_name',
      render: (r) => (
        r.assigned_to_name
          ? <span className="badge bg-indigo-100 text-indigo-700">{r.assigned_to_name}</span>
          : <span className="text-xs text-gray-400">Unassigned</span>
      ),
    },
    { header: 'By', accessor: 'created_by_name' },
    { header: 'Date', accessor: 'created_at', render: (r) => formatDate(r.created_at) },
  ]

  const statCards = isAdmin
    ? [
        { label: 'Total Leads', value: stats?.total || 0, icon: Target, tone: 'indigo' },
        { label: 'Unassigned', value: stats?.unassigned || 0, icon: Clock, tone: 'amber' },
        { label: 'Assigned', value: stats?.assigned || 0, icon: Users, tone: 'violet' },
        { label: 'Converted', value: stats?.converted || 0, icon: CheckCircle2, tone: 'emerald' },
      ]
    : isTelecaller
      ? [
          { label: 'My Leads', value: stats?.total || 0, icon: Target, tone: 'indigo' },
          { label: 'New', value: stats?.new || 0, icon: PhoneCall, tone: 'amber' },
          { label: 'Contacted', value: stats?.contacted || 0, icon: Clock, tone: 'violet' },
          { label: 'Converted', value: stats?.converted || 0, icon: CheckCircle2, tone: 'emerald' },
        ]
      : [
          { label: 'Assigned to Me', value: stats?.total || 0, icon: UserCheck, tone: 'indigo' },
          { label: 'New', value: stats?.new || 0, icon: PhoneCall, tone: 'amber' },
          { label: 'Qualified', value: stats?.qualified || 0, icon: Clock, tone: 'violet' },
          { label: 'Converted', value: stats?.converted || 0, icon: CheckCircle2, tone: 'emerald' },
        ]

  return (
    <div className="space-y-6 lead-theme">
      <div className="lead-hero">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="lead-hero-icon">
              <Target className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                {isAdmin ? 'Lead Management' : isTelecaller ? 'My Lead Pipeline' : 'Assigned Leads'}
              </h1>
              <p className="text-sm text-indigo-100 mt-1">
                {isAdmin
                  ? 'Review incoming leads and assign them to your sales team.'
                  : isTelecaller
                    ? 'Capture customer loan enquiries and track their progress.'
                    : 'Follow up on the leads your admin has assigned to you.'}
              </p>
            </div>
          </div>
          {canCreate && (
            <button onClick={openCreate} className="lead-hero-btn">
              <Plus className="h-4 w-4" /> Add Lead
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className={`lead-kpi lead-kpi-${card.tone}`}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
              <p className="text-3xl font-bold text-slate-900 mt-2">{card.value}</p>
            </div>
            <div className={`lead-kpi-icon lead-kpi-icon-${card.tone}`}>
              <card.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <Filter className="h-4 w-4" /> Filter pipeline
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <select
              className="select-field text-sm sm:w-48"
              value={filters.status}
              onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All statuses</option>
              {LEAD_STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            {isAdmin && (
              <select
                className="select-field text-sm sm:w-48"
                value={filters.assignment}
                onChange={(e) => setFilters((p) => ({ ...p, assignment: e.target.value }))}
              >
                <option value="">All leads</option>
                <option value="unassigned">Unassigned</option>
                <option value="assigned">Assigned</option>
              </select>
            )}
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={visibleLeads}
        loading={loading}
        pageSize={10}
        searchPlaceholder="Search by customer, mobile, location, notes..."
        actions={(row) => (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            {isAdmin && (
              <button
                onClick={() => openAssign(row)}
                className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="Assign lead"
              >
                <UserCheck className="h-4 w-4" />
              </button>
            )}
            {isEmployee && (
              <select
                value={row.status}
                onChange={(e) => handleStatusChange(row, e.target.value)}
                className="lead-inline-select"
                title="Update status"
              >
                {LEAD_STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            )}
            {(isAdmin || (isTelecaller && row.created_by === user?.id)) && (
              <>
                <button
                  onClick={() => openEdit(row)}
                  className="p-2 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                  title="Edit lead"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setDeleteId(row.id)}
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Delete lead"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        )}
      />

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editLead ? 'Edit Lead' : 'Capture New Lead'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name *</label>
              <input
                type="text"
                className="input-field"
                value={form.customer_name}
                onChange={(e) => setField('customer_name', e.target.value)}
                required
              />
              <FieldError>{errors.customer_name}</FieldError>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile *</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={15}
                className="input-field"
                value={form.mobile}
                onChange={(e) => setField('mobile', e.target.value)}
                placeholder="10-digit mobile number"
                required
              />
              <FieldError>{errors.mobile}</FieldError>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="name@example.com"
              />
              <FieldError>{errors.email}</FieldError>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <input
                type="text"
                className="input-field"
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loan Product</label>
              <select
                className="select-field"
                value={form.product}
                onChange={(e) => setForm((p) => ({ ...p, product: e.target.value }))}
              >
                <option value="">Select product</option>
                {PRODUCT_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Loan Amount (₹)</label>
              <input
                type="number"
                className="input-field"
                value={form.loan_amount}
                onChange={(e) => setForm((p) => ({ ...p, loan_amount: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
              <select
                className="select-field"
                value={form.source}
                onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
              >
                {LEAD_SOURCE_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                className="select-field"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                {LEAD_PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                className="select-field"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {LEAD_STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              className="input-field"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Call summary, customer requirements, follow-up notes..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-outline flex-1">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 bg-indigo-600 hover:bg-indigo-700">
              {saving ? 'Saving...' : editLead ? 'Update Lead' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={!!assignLead}
        onClose={() => { setAssignLead(null); setAssignTo('') }}
        title="Assign Lead"
        size="sm"
      >
        <div className="space-y-4">
          <div className="lead-assign-preview">
            <p className="font-semibold text-slate-900">{assignLead?.customer_name}</p>
            <p className="text-sm text-slate-500">{assignLead?.mobile}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Assign to employee</label>
            <select
              className="select-field"
              value={assignTo}
              onChange={(e) => setAssignTo(e.target.value)}
            >
              <option value="">Unassigned</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name} ({employee.email})
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => { setAssignLead(null); setAssignTo('') }} className="btn-outline flex-1">
              Cancel
            </button>
            <button
              onClick={handleAssign}
              disabled={assigning}
              className="btn-primary flex-1 bg-indigo-600 hover:bg-indigo-700"
            >
              {assigning ? 'Assigning...' : 'Save Assignment'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Lead"
        message="Are you sure you want to delete this lead? This action cannot be undone."
        confirmText="Delete"
        danger
      />
    </div>
  )
}
