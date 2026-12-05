import { useState, useEffect } from 'react'
import { Plus, Edit3, Trash2, Key, Headphones, PhoneCall } from 'lucide-react'
import toast from 'react-hot-toast'
import { userAPI } from '../../services/api'
import DataTable from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FieldError from '../../components/ui/FieldError'
import { formatDateTime } from '../../utils/helpers'
import { validateEmail, validateMobile, normalizeEmail, normalizeMobile, hasErrors, firstError } from '../../utils/validators'

export default function TelecallerManagement() {
  const [telecallers, setTelecallers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showResetPw, setShowResetPw] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [resetUserId, setResetUserId] = useState(null)
  const [resetPassword, setResetPassword] = useState('')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchTelecallers() }, [])

  const setField = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  const fetchTelecallers = async () => {
    try {
      const res = await userAPI.list({ role: 'telecaller', page_size: 500 })
      setTelecallers(res.data.results || [])
    } catch {
      toast.error('Failed to load telecallers')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditUser(null)
    setForm({ name: '', email: '', phone: '', password: '' })
    setErrors({})
    setShowModal(true)
  }

  const openEdit = (user) => {
    setEditUser(user)
    setForm({ name: user.name, email: user.email, phone: user.phone, password: '' })
    setErrors({})
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      name: form.name.trim() ? '' : 'Name is required',
      email: validateEmail(form.email, { required: true }),
      phone: validateMobile(form.phone, { required: true }),
      password: !editUser && !form.password ? 'Password is required' : '',
    }
    setErrors(next)
    if (hasErrors(next)) {
      toast.error(firstError(next))
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        email: normalizeEmail(form.email),
        phone: normalizeMobile(form.phone),
      }
      if (editUser) {
        await userAPI.update(editUser.id, {
          ...payload,
          role: 'telecaller',
        })
        toast.success('Telecaller updated')
      } else {
        await userAPI.create({ ...payload, password: form.password, role: 'telecaller' })
        toast.success('Telecaller created with login credentials')
      }
      setShowModal(false)
      fetchTelecallers()
    } catch (err) {
      const msg = err.response?.data?.error || Object.values(err.response?.data || {}).flat().join(', ') || 'Failed to save telecaller'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      await userAPI.delete(deleteId)
      toast.success('Telecaller deleted')
      setDeleteId(null)
      fetchTelecallers()
    } catch {
      toast.error('Failed to delete telecaller')
    }
  }

  const handleResetPassword = async () => {
    if (!resetPassword) { toast.error('Enter a new password'); return }
    try {
      await userAPI.resetPassword({ user_id: resetUserId, new_password: resetPassword })
      toast.success('Password reset successful')
      setShowResetPw(false)
      setResetPassword('')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reset password')
    }
  }

  const columns = [
    {
      header: 'Telecaller',
      accessor: 'name',
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
            {r.name?.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-800">{r.name}</p>
            <p className="text-xs text-gray-400">{r.email}</p>
          </div>
        </div>
      ),
    },
    { header: 'Phone', accessor: 'phone' },
    {
      header: 'Role',
      accessor: 'role',
      render: (r) => <span className="badge bg-indigo-100 text-indigo-700 capitalize">{r.role}</span>,
    },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (r) => (
        <span className={`badge ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {r.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    { header: 'Created', accessor: 'created_at', render: (r) => formatDateTime(r.created_at) },
  ]

  return (
    <div className="space-y-6">
      <div className="lead-hero">
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="lead-hero-icon">
              <Headphones className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Telecaller Team</h1>
              <p className="text-sm text-indigo-100 mt-1">
                Create telecaller logins. They can sign in and add customer leads.
              </p>
            </div>
          </div>
          <button onClick={openCreate} className="lead-hero-btn">
            <Plus className="h-4 w-4" /> Add Telecaller
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="lead-kpi lead-kpi-indigo">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Telecallers</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">{telecallers.length}</p>
          </div>
          <div className="lead-kpi-icon lead-kpi-icon-indigo">
            <Headphones className="h-5 w-5" />
          </div>
        </div>
        <div className="lead-kpi lead-kpi-emerald">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Logins</p>
            <p className="text-3xl font-bold text-slate-900 mt-2">
              {telecallers.filter((t) => t.is_active).length}
            </p>
          </div>
          <div className="lead-kpi-icon lead-kpi-icon-emerald">
            <PhoneCall className="h-5 w-5" />
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={telecallers}
        loading={loading}
        searchPlaceholder="Search telecallers by name, email, phone..."
        actions={(row) => (
          <div className="flex items-center justify-end gap-2">
            <button
              onClick={() => { setResetUserId(row.id); setShowResetPw(true) }}
              className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"
              title="Reset Password"
            >
              <Key className="h-4 w-4" />
            </button>
            <button onClick={() => openEdit(row)} className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg" title="Edit">
              <Edit3 className="h-4 w-4" />
            </button>
            <button onClick={() => setDeleteId(row.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editUser ? 'Edit Telecaller' : 'Create Telecaller Login'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" className="input-field" value={form.name} onChange={(e) => setField('name', e.target.value)} autoComplete="name" required />
            <FieldError>{errors.name}</FieldError>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email (login)</label>
            <input type="email" className="input-field" value={form.email} onChange={(e) => setField('email', e.target.value)} autoComplete="email" required />
            <FieldError>{errors.email}</FieldError>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input type="tel" inputMode="numeric" maxLength={15} className="input-field" value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="10-digit mobile number" autoComplete="tel" required />
            <FieldError>{errors.phone}</FieldError>
          </div>
          {!editUser && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input type="password" className="input-field" value={form.password} onChange={(e) => setField('password', e.target.value)} autoComplete="new-password" required />
              <FieldError>{errors.password}</FieldError>
            </div>
          )}
          <p className="text-xs text-gray-400">
            Telecallers sign in with their email and password, then create leads from “My Lead Pipeline”.
          </p>
          <button type="submit" disabled={saving} className="btn-primary w-full bg-indigo-600 hover:bg-indigo-700">
            {saving ? 'Saving...' : editUser ? 'Update Telecaller' : 'Create Telecaller'}
          </button>
        </form>
      </Modal>

      <Modal isOpen={showResetPw} onClose={() => { setShowResetPw(false); setResetPassword('') }} title="Reset Password" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Enter a new login password for this telecaller.</p>
          <input type="password" className="input-field" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="New password" />
          <button onClick={handleResetPassword} className="btn-primary w-full">Reset Password</button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Telecaller"
        message="Are you sure you want to delete this telecaller? Their leads will remain visible to admins, but they will lose login access."
        confirmText="Delete"
        danger
      />
    </div>
  )
}
