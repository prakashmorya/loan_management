import { useState, useEffect } from 'react'
import { Plus, Edit3, Trash2, Key } from 'lucide-react'
import toast from 'react-hot-toast'
import { userAPI } from '../../services/api'
import DataTable from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FieldError from '../../components/ui/FieldError'
import { formatDateTime } from '../../utils/helpers'
import { validateEmail, validateMobile, normalizeEmail, normalizeMobile, hasErrors, firstError } from '../../utils/validators'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showResetPw, setShowResetPw] = useState(false)
  const [editUser, setEditUser] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [resetUserId, setResetUserId] = useState(null)
  const [resetPassword, setResetPassword] = useState('')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'employee' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchUsers() }, [])

  const setField = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  const fetchUsers = async () => {
    try {
      const res = await userAPI.list()
      setUsers(res.data.results)
    } catch {
      toast.error('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditUser(null)
    setForm({ name: '', email: '', phone: '', password: '', role: 'employee' })
    setErrors({})
    setShowModal(true)
  }

  const openEdit = (user) => {
    setEditUser(user)
    setForm({ name: user.name, email: user.email, phone: user.phone, password: '', role: user.role })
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
        await userAPI.update(editUser.id, { ...payload, role: form.role })
        toast.success('User updated')
      } else {
        await userAPI.create({ ...payload, password: form.password, role: form.role })
        toast.success('User created')
      }
      setShowModal(false)
      fetchUsers()
    } catch (err) {
      const msg = err.response?.data?.error || Object.values(err.response?.data || {}).flat().join(', ') || 'Failed to save user'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      await userAPI.delete(deleteId)
      toast.success('User deleted')
      setDeleteId(null)
      fetchUsers()
    } catch {
      toast.error('Failed to delete user')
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
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone' },
    {
      header: 'Role',
      accessor: 'role',
      render: (r) => (
        <span className={`badge ${r.role === 'admin' || r.role === 'super_admin' ? 'bg-purple-100 text-purple-700' : r.role === 'telecaller' ? 'bg-indigo-100 text-indigo-700' : 'bg-blue-100 text-blue-700'}`}>
          {r.role}
        </span>
      ),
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500 mt-1">Manage system users and their roles</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add User
        </button>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        searchPlaceholder="Search by name, email, phone..."
        actions={(row) => (
          <div className="flex items-center justify-end gap-2">
            <button onClick={() => { setResetUserId(row.id); setShowResetPw(true) }}
              className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg" title="Reset Password">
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

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editUser ? 'Edit User' : 'Create User'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input type="text" className="input-field" value={form.name} onChange={(e) => setField('name', e.target.value)} autoComplete="name" required />
            <FieldError>{errors.name}</FieldError>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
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
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select className="select-field" value={form.role} onChange={(e) => setField('role', e.target.value)}>
              <option value="employee">Employee</option>
              <option value="telecaller">Telecaller</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Saving...' : editUser ? 'Update User' : 'Create User'}
          </button>
        </form>
      </Modal>

      <Modal isOpen={showResetPw} onClose={() => { setShowResetPw(false); setResetPassword('') }} title="Reset Password" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Enter a new password for the user.</p>
          <input type="password" className="input-field" value={resetPassword} onChange={(e) => setResetPassword(e.target.value)} placeholder="New password" />
          <button onClick={handleResetPassword} className="btn-primary w-full">Reset Password</button>
        </div>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        title="Delete User" message="Are you sure you want to delete this user? This action cannot be undone."
        confirmText="Delete" danger
      />
    </div>
  )
}
