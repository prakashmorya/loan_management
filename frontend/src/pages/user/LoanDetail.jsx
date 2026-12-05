import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit3, Upload, Clock, CheckCircle, XCircle, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { loanAPI, documentAPI } from '../../services/api'
import { formatCurrency, formatDateTime, getStatusBadgeClass, getStatusLabel, getProductLabel, formatDate } from '../../utils/helpers'
import Modal from '../../components/ui/Modal'
import FieldError from '../../components/ui/FieldError'
import useAuthStore from '../../store/authStore'
import { validateEmail, normalizeEmail, hasErrors, firstError } from '../../utils/validators'

export default function LoanDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const backPath = user?.role === 'admin' || user?.role === 'super_admin' ? '/admin/loans' : '/user/loans'
  const [loan, setLoan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [note, setNote] = useState('')
  const [noteLoading, setNoteLoading] = useState(false)
  const [showDocModal, setShowDocModal] = useState(false)
  const [docForm, setDocForm] = useState({ document_type: '', file: null })
  const [docUploading, setDocUploading] = useState(false)
  const [emailSending, setEmailSending] = useState(false)
  const [showEmailModal, setShowEmailModal] = useState(false)
  const [emailForm, setEmailForm] = useState({ from_email: '', to_email: '' })
  const [emailErrors, setEmailErrors] = useState({})

  useEffect(() => { fetchLoan() }, [id])

  const fetchLoan = async () => {
    try {
      const res = await loanAPI.detail(id)
      setLoan(res.data)
    } catch {
      toast.error('Failed to load loan details')
    } finally {
      setLoading(false)
    }
  }

  const handleAddNote = async () => {
    if (!note.trim()) return
    setNoteLoading(true)
    try {
      await loanAPI.addNote(id, { note })
      toast.success('Note added')
      setNote('')
      fetchLoan()
    } catch {
      toast.error('Failed to add note')
    } finally {
      setNoteLoading(false)
    }
  }

  const handleDocUpload = async (e) => {
    e.preventDefault()
    if (!docForm.document_type || !docForm.file) {
      toast.error('Please select document type and file')
      return
    }
    setDocUploading(true)
    try {
      const formData = new FormData()
      formData.append('loan_application', id)
      formData.append('document_type', docForm.document_type)
      formData.append('file', docForm.file)
      formData.append('description', docForm.document_type)
      await documentAPI.upload(formData)
      toast.success('Document uploaded')
      setShowDocModal(false)
      setDocForm({ document_type: '', file: null })
      fetchLoan()
    } catch {
      toast.error('Failed to upload document')
    } finally {
      setDocUploading(false)
    }
  }

  const handleStatusChange = async (newStatus) => {
    try {
      await loanAPI.updateStatus(id, { status: newStatus })
      toast.success(`Status updated to ${getStatusLabel(newStatus)}`)
      fetchLoan()
    } catch {
      toast.error('Failed to update status')
    }
  }

  const handleOpenEmailModal = () => {
    setEmailForm({
      from_email: '',
      to_email: loan?.customer?.email || '',
    })
    setEmailErrors({})
    setShowEmailModal(true)
  }

  const handleSendEmail = async () => {
    const next = {
      from_email: validateEmail(emailForm.from_email),
      to_email: validateEmail(emailForm.to_email, { required: true }),
    }
    setEmailErrors(next)
    if (hasErrors(next)) {
      toast.error(firstError(next))
      return
    }
    setEmailSending(true)
    try {
      await loanAPI.sendStatusEmail(id, {
        from_email: normalizeEmail(emailForm.from_email),
        to_email: normalizeEmail(emailForm.to_email),
      })
      toast.success('Status email sent')
      setShowEmailModal(false)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send email')
    } finally {
      setEmailSending(false)
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" /></div>
  }

  if (!loan) {
    return <div className="text-center py-12 text-gray-500">Loan not found</div>
  }

  const InfoRow = ({ label, value }) => (
    <div className="flex justify-between py-2 border-b border-gray-50">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900">{value || '-'}</span>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(backPath)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Loan #{loan.s_no}</h1>
            <p className="text-gray-500">{loan.customer?.customer_name} - {loan.bank_nbfc}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={getStatusBadgeClass(loan.status)}>{getStatusLabel(loan.status)}</span>
          {user?.role === 'employee' && (
            <button onClick={() => navigate(`/user/loans/${id}/edit`)} className="btn-outline flex items-center gap-2">
              <Edit3 className="h-4 w-4" /> Edit
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Loan Details</h3>
            <div className="grid grid-cols-2 gap-x-8">
              <div>
                <InfoRow label="LOS/App ID" value={loan.los_app_id} />
                <InfoRow label="Login Date" value={formatDate(loan.login_date)} />
                <InfoRow label="Product" value={getProductLabel(loan.product)} />
                <InfoRow label="Loan Type" value={loan.loan_type} />
                <InfoRow label="Location" value={loan.location} />
                <InfoRow label="Sourcing" value={loan.sourcing} />
              </div>
              <div>
                <InfoRow label="Loan Amount" value={formatCurrency(loan.loan_amount)} />
                <InfoRow label="Tenure" value={loan.tenure ? `${loan.tenure} months` : '-'} />
                <InfoRow label="Interest Rate" value={loan.interest_rate ? `${loan.interest_rate}%` : '-'} />
                <InfoRow label="Valuation" value={formatCurrency(loan.valuation)} />
                <InfoRow label="CIBIL" value={loan.cibil} />
                <InfoRow label="Insurance" value={loan.insurance} />
              </div>
            </div>
            {loan.remarks && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Remarks:</p>
                <p className="text-sm text-gray-700 mt-1">{loan.remarks}</p>
              </div>
            )}
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Status History</h3>
              <div className="flex items-center gap-2">
                <select
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-1.5"
                  defaultValue=""
                >
                  <option value="" disabled>Update Status</option>
                  <option value="pending">Pending</option>
                  <option value="in_review">In Review</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="disbursed">Disbursed</option>
                  <option value="closed">Closed</option>
                </select>
                <button
                  onClick={handleOpenEmailModal}
                  disabled={!loan?.customer?.email}
                  className="btn-outline flex items-center gap-1.5 text-sm py-1.5"
                  title={!loan?.customer?.email ? 'Customer has no email' : 'Send status email to customer'}
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </div>
            </div>
            {loan.status_history?.length > 0 ? (
              <div className="space-y-3">
                {loan.status_history.map((h, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="p-1.5 rounded-full bg-gray-200 mt-0.5">
                      {h.new_status === 'approved' ? <CheckCircle className="h-3 w-3 text-green-600" /> :
                       h.new_status === 'rejected' ? <XCircle className="h-3 w-3 text-red-600" /> :
                       <Clock className="h-3 w-3 text-orange-600" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className={getStatusBadgeClass(h.new_status)}>{getStatusLabel(h.new_status)}</span>
                        <span className="text-xs text-gray-400">by {h.changed_by_name}</span>
                      </div>
                      {h.remarks && <p className="text-sm text-gray-500 mt-1">{h.remarks}</p>}
                      <p className="text-xs text-gray-400 mt-1">{formatDateTime(h.changed_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No status changes yet</p>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Notes</h3>
            <div className="space-y-3 mb-4">
              {loan.notes?.length > 0 ? loan.notes.map((n, i) => (
                <div key={i} className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700">{n.note}</p>
                  <p className="text-xs text-gray-400 mt-1">By {n.created_by_name} on {formatDateTime(n.created_at)}</p>
                </div>
              )) : <p className="text-sm text-gray-400">No notes yet</p>}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note..."
                className="input-field flex-1"
                onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
              />
              <button onClick={handleAddNote} disabled={noteLoading} className="btn-primary">
                {noteLoading ? '...' : 'Add'}
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Customer Details</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  {loan.customer?.customer_name?.charAt(0)}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{loan.customer?.customer_name}</p>
                  <p className="text-xs text-gray-500">{loan.customer?.mobile}</p>
                </div>
              </div>
              <InfoRow label="Email" value={loan.customer?.email} />
              <InfoRow label="PAN" value={loan.customer?.pan_number} />
              <InfoRow label="Aadhaar" value={loan.customer?.aadhaar_number} />
              <InfoRow label="Employment" value={loan.customer?.employment_type} />
              <InfoRow label="Income" value={formatCurrency(loan.customer?.income)} />
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Documents</h3>
              <button onClick={() => setShowDocModal(true)} className="btn-outline flex items-center gap-1 text-sm py-1.5">
                <Upload className="h-3.5 w-3.5" /> Upload
              </button>
            </div>
            {loan.documents?.length > 0 ? (
              <div className="space-y-2">
                {loan.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{doc.document_type}</p>
                      <p className="text-xs text-gray-400">{formatDateTime(doc.uploaded_at)}</p>
                    </div>
                    <a href={doc.file} target="_blank" className="text-orange-500 hover:text-orange-600 text-sm font-medium">View</a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No documents uploaded</p>
            )}
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Info</h3>
            <InfoRow label="Sales Manager" value={loan.sales_manager} />
            <InfoRow label="RM" value={loan.rm} />
            <InfoRow label="Vehicle No" value={loan.vehicle_no} />
            <InfoRow label="Cross Sell" value={loan.cross_sell} />
            <InfoRow label="Created By" value={loan.created_by_name} />
            <InfoRow label="Created At" value={formatDateTime(loan.created_at)} />
          </div>
        </div>
      </div>

      <Modal isOpen={showEmailModal} onClose={() => setShowEmailModal(false)} title="Send Status Email" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Email</label>
            <input
              type="email"
              className="input-field"
              placeholder="sender@example.com"
              value={emailForm.from_email}
              onChange={(e) => {
                setEmailForm((p) => ({ ...p, from_email: e.target.value }))
                if (emailErrors.from_email) setEmailErrors((p) => ({ ...p, from_email: '' }))
              }}
            />
            <p className="text-xs text-gray-400 mt-1">Leave empty to use default sender</p>
            <FieldError>{emailErrors.from_email}</FieldError>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To Email</label>
            <input
              type="email"
              className="input-field"
              placeholder="recipient@example.com"
              value={emailForm.to_email}
              onChange={(e) => {
                setEmailForm((p) => ({ ...p, to_email: e.target.value }))
                if (emailErrors.to_email) setEmailErrors((p) => ({ ...p, to_email: '' }))
              }}
              required
            />
            <FieldError>{emailErrors.to_email}</FieldError>
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={() => setShowEmailModal(false)} className="btn-outline flex-1">Cancel</button>
            <button onClick={handleSendEmail} disabled={emailSending} className="btn-primary flex-1">
              {emailSending ? 'Sending...' : 'Send Email'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDocModal} onClose={() => setShowDocModal(false)} title="Upload Document" size="sm">
        <form onSubmit={handleDocUpload} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Document Type</label>
            <select
              className="select-field"
              value={docForm.document_type}
              onChange={(e) => setDocForm((p) => ({ ...p, document_type: e.target.value }))}
              required
            >
              <option value="">Select type</option>
              <option value="aadhaar">Aadhaar Card</option>
              <option value="pan">PAN Card</option>
              <option value="bank_statement">Bank Statement</option>
              <option value="salary_slip">Salary Slip</option>
              <option value="income_proof">Income Proof</option>
              <option value="property_doc">Property Document</option>
              <option value="photo">Photograph</option>
              <option value="application_form">Application Form</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">File</label>
            <input
              type="file"
              className="input-field"
              onChange={(e) => setDocForm((p) => ({ ...p, file: e.target.files[0] }))}
              required
            />
          </div>
          <button type="submit" disabled={docUploading} className="btn-primary w-full">
            {docUploading ? 'Uploading...' : 'Upload Document'}
          </button>
        </form>
      </Modal>
    </div>
  )
}
