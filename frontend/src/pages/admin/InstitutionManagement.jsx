import { useState, useEffect } from 'react'
import { Plus, Edit3, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { institutionAPI } from '../../services/api'
import DataTable from '../../components/ui/DataTable'
import Modal from '../../components/ui/Modal'
import ConfirmDialog from '../../components/ui/ConfirmDialog'
import FieldError from '../../components/ui/FieldError'
import { validateEmail, validateMobile, normalizeEmail, normalizeMobile, hasErrors, firstError } from '../../utils/validators'

export default function InstitutionManagement() {
  const [institutions, setInstitutions] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editInst, setEditInst] = useState(null)
  const [deleteId, setDeleteId] = useState(null)
  const [form, setForm] = useState({ institution_name: '', type: 'bank', contact_person: '', contact_email: '', contact_phone: '', address: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => { fetchInstitutions() }, [])

  const setField = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }))
    if (errors[field]) setErrors((p) => ({ ...p, [field]: '' }))
  }

  const fetchInstitutions = async () => {
    try {
      const res = await institutionAPI.list()
      setInstitutions(res.data.results)
    } catch {
      toast.error('Failed to load institutions')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditInst(null)
    setForm({ institution_name: '', type: 'bank', contact_person: '', contact_email: '', contact_phone: '', address: '' })
    setErrors({})
    setShowModal(true)
  }

  const openEdit = (inst) => {
    setEditInst(inst)
    setForm({
      institution_name: inst.institution_name,
      type: inst.type,
      contact_person: inst.contact_person || '',
      contact_email: inst.contact_email || '',
      contact_phone: inst.contact_phone || '',
      address: inst.address || '',
    })
    setErrors({})
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      institution_name: form.institution_name.trim() ? '' : 'Institution name is required',
      contact_email: validateEmail(form.contact_email),
      contact_phone: validateMobile(form.contact_phone),
    }
    setErrors(next)
    if (hasErrors(next)) {
      toast.error(firstError(next))
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...form,
        institution_name: form.institution_name.trim(),
        contact_email: normalizeEmail(form.contact_email) || null,
        contact_phone: normalizeMobile(form.contact_phone) || null,
      }
      if (editInst) {
        await institutionAPI.update(editInst.id, payload)
        toast.success('Institution updated')
      } else {
        await institutionAPI.create(payload)
        toast.success('Institution created')
      }
      setShowModal(false)
      fetchInstitutions()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save institution')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    try {
      await institutionAPI.delete(deleteId)
      toast.success('Institution deleted')
      setDeleteId(null)
      fetchInstitutions()
    } catch {
      toast.error('Failed to delete institution')
    }
  }

  const columns = [
    { header: 'Name', accessor: 'institution_name' },
    {
      header: 'Type',
      accessor: 'type',
      render: (r) => (
        <span className={`badge ${r.type === 'bank' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
          {r.type === 'bank' ? 'Bank' : 'NBFC'}
        </span>
      ),
    },
    { header: 'Contact Person', accessor: 'contact_person' },
    { header: 'Email', accessor: 'contact_email' },
    { header: 'Phone', accessor: 'contact_phone' },
    {
      header: 'Status',
      accessor: 'is_active',
      render: (r) => (
        <span className={`badge ${r.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {r.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Banks & NBFCs</h1>
          <p className="text-gray-500 mt-1">Manage financial institutions</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add Institution
        </button>
      </div>

      <DataTable
        columns={columns}
        data={institutions}
        loading={loading}
        searchPlaceholder="Search by name, contact..."
        actions={(row) => (
          <div className="flex items-center justify-end gap-2">
            <button onClick={() => openEdit(row)} className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg" title="Edit">
              <Edit3 className="h-4 w-4" />
            </button>
            <button onClick={() => setDeleteId(row.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      />

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editInst ? 'Edit Institution' : 'Add Institution'} size="md">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Institution Name</label>
              <input type="text" className="input-field" value={form.institution_name} onChange={(e) => setField('institution_name', e.target.value)} required />
              <FieldError>{errors.institution_name}</FieldError>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select className="select-field" value={form.type} onChange={(e) => setField('type', e.target.value)}>
                <option value="bank">Bank</option>
                <option value="nbfc">NBFC</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Person</label>
              <input type="text" className="input-field" value={form.contact_person} onChange={(e) => setField('contact_person', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Email</label>
              <input type="email" className="input-field" value={form.contact_email} onChange={(e) => setField('contact_email', e.target.value)} />
              <FieldError>{errors.contact_email}</FieldError>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
              <input type="tel" inputMode="numeric" maxLength={15} className="input-field" value={form.contact_phone} onChange={(e) => setField('contact_phone', e.target.value)} placeholder="10-digit mobile number" />
              <FieldError>{errors.contact_phone}</FieldError>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <textarea className="input-field" rows={2} value={form.address} onChange={(e) => setField('address', e.target.value)} />
          </div>
          <button type="submit" disabled={saving} className="btn-primary w-full">
            {saving ? 'Saving...' : editInst ? 'Update Institution' : 'Create Institution'}
          </button>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        title="Delete Institution" message="Are you sure you want to delete this institution?"
        confirmText="Delete" danger
      />
    </div>
  )
}
