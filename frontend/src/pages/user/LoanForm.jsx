import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { loanAPI, customerAPI, institutionAPI } from '../../services/api'
import FieldError from '../../components/ui/FieldError'
import { validateEmail, validateMobile, normalizeEmail, normalizeMobile, hasErrors, firstError } from '../../utils/validators'

const emptyForm = {
  login_date: '',
  los_app_id: '',
  location: '',
  contact_no: '',
  product: '',
  customer_name: '',
  customer_mobile: '',
  customer_email: '',
  customer_address: '',
  customer_aadhaar_number: '',
  customer_pan_number: '',
  customer_employment_type: '',
  customer_income: '',
  bank_nbfc_id: '',
  loan_type: '',
  loan_amount: '',
  tenure: '',
  interest_rate: '',
  valuation: '',
  cibil: '',
  cross_sell: '',
  insurance: '',
  vehicle_no: '',
  sales_manager: '',
  rm: '',
  status: 'pending',
  remarks: '',
  sourcing: '',
}

export default function LoanForm() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()
  const [form, setForm] = useState(emptyForm)
  const [institutions, setInstitutions] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(isEdit)

  useEffect(() => {
    loadDependencies()
    if (isEdit) loadLoan()
  }, [id])

  const loadDependencies = async () => {
    try {
      const res = await institutionAPI.list()
      setInstitutions(res.data.results)
    } catch {
      toast.error('Failed to load form data')
    }
  }

  const loadLoan = async () => {
    try {
      const res = await loanAPI.detail(id)
      const d = res.data
      setForm({
        login_date: d.login_date || '',
        los_app_id: d.los_app_id || '',
        location: d.location || '',
        contact_no: d.contact_no || '',
        product: d.product || '',
        customer_id: d.customer?.id || '',
        customer_name: d.customer?.customer_name || '',
        customer_mobile: d.customer?.mobile || '',
        customer_email: d.customer?.email || '',
        customer_address: d.customer?.address || '',
        customer_aadhaar_number: d.customer?.aadhaar_number || '',
        customer_pan_number: d.customer?.pan_number || '',
        customer_employment_type: d.customer?.employment_type || '',
        customer_income: d.customer?.income || '',
        bank_nbfc_id: d.bank_nbfc_id || '',
        loan_type: d.loan_type || '',
        loan_amount: d.loan_amount || '',
        tenure: d.tenure || '',
        interest_rate: d.interest_rate || '',
        valuation: d.valuation || '',
        cibil: d.cibil || '',
        cross_sell: d.cross_sell || '',
        insurance: d.insurance || '',
        vehicle_no: d.vehicle_no || '',
        sales_manager: d.sales_manager || '',
        rm: d.rm || '',
        status: d.status || 'pending',
        remarks: d.remarks || '',
        sourcing: d.sourcing || '',
      })
    } catch {
      toast.error('Failed to load loan details')
    } finally {
      setFetching(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {
      customer_name: form.customer_name.trim() ? '' : 'Customer name is required',
      customer_mobile: validateMobile(form.customer_mobile, { required: true }),
      customer_email: validateEmail(form.customer_email),
    }
    setErrors(next)
    if (hasErrors(next)) { toast.error(firstError(next)); return }
    if (!form.bank_nbfc_id) { toast.error('Please select a bank/NBFC'); return }

    setLoading(true)
    try {
      let customerId = form.customer_id
      const customerPayload = {
        customer_name: form.customer_name.trim(),
        mobile: normalizeMobile(form.customer_mobile),
        email: normalizeEmail(form.customer_email) || null,
        address: form.customer_address,
        aadhaar_number: form.customer_aadhaar_number,
        pan_number: form.customer_pan_number,
        employment_type: form.customer_employment_type,
        income: form.customer_income ? parseFloat(form.customer_income) : null,
      }

      if (isEdit && customerId) {
        await customerAPI.update(customerId, customerPayload)
      } else if (!isEdit) {
        const custRes = await customerAPI.create(customerPayload)
        customerId = custRes.data.id
      }

      const payload = {
        ...form,
        customer_id: customerId,
        loan_amount: form.loan_amount ? parseFloat(form.loan_amount) : null,
        tenure: form.tenure ? parseInt(form.tenure) : null,
        interest_rate: form.interest_rate ? parseFloat(form.interest_rate) : null,
        valuation: form.valuation ? parseFloat(form.valuation) : null,
        cibil: form.cibil ? parseInt(form.cibil) : null,
      }

      delete payload.customer_name
      delete payload.customer_mobile
      delete payload.customer_email
      delete payload.customer_address
      delete payload.customer_aadhaar_number
      delete payload.customer_pan_number
      delete payload.customer_employment_type
      delete payload.customer_income

      if (isEdit) {
        await loanAPI.update(id, payload)
        toast.success('Loan updated successfully')
      } else {
        await loanAPI.create(payload)
        toast.success('Loan created successfully')
      }
      navigate('/user/loans')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save loan')
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full" /></div>
  }

  const inputClass = "input-field"
  const selectClass = "select-field"
  const labelClass = "block text-sm font-medium text-gray-700 mb-1"
  const gridClass = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{isEdit ? 'Edit Loan' : 'Add New Loan'}</h1>
        <p className="text-gray-500 mt-1">{isEdit ? 'Update loan application details' : 'Create a new loan application'}</p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-6" noValidate>
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Basic Information</h3>
          <div className={gridClass}>
            <div>
              <label className={labelClass}>Login Date</label>
              <input type="date" name="login_date" value={form.login_date} onChange={handleChange} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>LOS/App ID</label>
              <input type="text" name="los_app_id" value={form.los_app_id} onChange={handleChange} placeholder="e.g. LOS0001" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Location</label>
              <input type="text" name="location" value={form.location} onChange={handleChange} placeholder="City/Location" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Contact No</label>
              <input type="text" name="contact_no" value={form.contact_no} onChange={handleChange} placeholder="Phone number" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Product</label>
              <select name="product" value={form.product} onChange={handleChange} className={selectClass}>
                <option value="">Select Product</option>
                <option value="home_loan">Home Loan</option>
                <option value="personal_loan">Personal Loan</option>
                <option value="business_loan">Business Loan</option>
                <option value="car_loan">Car Loan</option>
                <option value="education_loan">Education Loan</option>
                <option value="gold_loan">Gold Loan</option>
                <option value="mortgage_loan">Mortgage Loan</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Sourcing</label>
              <select name="sourcing" value={form.sourcing} onChange={handleChange} className={selectClass}>
                <option value="">Select Sourcing</option>
                <option value="direct">Direct</option>
                <option value="dsa">DSA</option>
                <option value="reference">Reference</option>
                <option value="online">Online</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Customer Details</h3>
          <div className={gridClass}>
            <div>
              <label className={`${labelClass} after:content-['*'] after:ml-1 after:text-red-500`}>Customer Name</label>
              <input type="text" name="customer_name" value={form.customer_name} onChange={handleChange} placeholder="Enter customer name" className={inputClass} required />
              <FieldError>{errors.customer_name}</FieldError>
            </div>
            <div>
              <label className={`${labelClass} after:content-['*'] after:ml-1 after:text-red-500`}>Mobile</label>
              <input type="tel" inputMode="numeric" maxLength={15} name="customer_mobile" value={form.customer_mobile} onChange={handleChange} placeholder="10-digit mobile number" className={inputClass} />
              <FieldError>{errors.customer_mobile}</FieldError>
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input type="email" name="customer_email" value={form.customer_email} onChange={handleChange} placeholder="Email address" className={inputClass} />
              <FieldError>{errors.customer_email}</FieldError>
            </div>
            <div>
              <label className={labelClass}>Aadhaar Number</label>
              <input type="text" name="customer_aadhaar_number" value={form.customer_aadhaar_number} onChange={handleChange} placeholder="Aadhaar number" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>PAN Number</label>
              <input type="text" name="customer_pan_number" value={form.customer_pan_number} onChange={handleChange} placeholder="PAN number" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Employment Type</label>
              <select name="customer_employment_type" value={form.customer_employment_type} onChange={handleChange} className={selectClass}>
                <option value="">Select</option>
                <option value="salaried">Salaried</option>
                <option value="self_employed">Self Employed</option>
                <option value="business">Business</option>
                <option value="professional">Professional</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Income (₹)</label>
              <input type="number" name="customer_income" value={form.customer_income} onChange={handleChange} placeholder="Monthly income" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Address</label>
              <input type="text" name="customer_address" value={form.customer_address} onChange={handleChange} placeholder="Customer address" className={inputClass} />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Bank & Loan</h3>
          <div className={gridClass}>
            <div>
              <label className={`${labelClass} after:content-['*'] after:ml-1 after:text-red-500`}>Bank/NBFC</label>
              <select name="bank_nbfc_id" value={form.bank_nbfc_id} onChange={handleChange} className={selectClass} required>
                <option value="">Select Institution</option>
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>{inst.institution_name} ({inst.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Loan Type</label>
              <input type="text" name="loan_type" value={form.loan_type} onChange={handleChange} placeholder="e.g. Home Loan" className={inputClass} />
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Financial Details</h3>
          <div className={gridClass}>
            <div>
              <label className={labelClass}>Loan Amount (₹)</label>
              <input type="number" name="loan_amount" value={form.loan_amount} onChange={handleChange} placeholder="Amount" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Tenure (Months)</label>
              <input type="number" name="tenure" value={form.tenure} onChange={handleChange} placeholder="e.g. 60" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Interest Rate (%)</label>
              <input type="number" step="0.01" name="interest_rate" value={form.interest_rate} onChange={handleChange} placeholder="e.g. 8.5" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Valuation (₹)</label>
              <input type="number" name="valuation" value={form.valuation} onChange={handleChange} placeholder="Property value" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>CIBIL Score</label>
              <input type="number" name="cibil" value={form.cibil} onChange={handleChange} placeholder="e.g. 750" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Insurance</label>
              <select name="insurance" value={form.insurance} onChange={handleChange} className={selectClass}>
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Additional Details</h3>
          <div className={gridClass}>
            <div>
              <label className={labelClass}>Cross Sell</label>
              <input type="text" name="cross_sell" value={form.cross_sell} onChange={handleChange} placeholder="Cross sell products" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Vehicle No</label>
              <input type="text" name="vehicle_no" value={form.vehicle_no} onChange={handleChange} placeholder="Vehicle number" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Sales Manager</label>
              <input type="text" name="sales_manager" value={form.sales_manager} onChange={handleChange} placeholder="Sales manager name" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>RM</label>
              <input type="text" name="rm" value={form.rm} onChange={handleChange} placeholder="Relationship manager" className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select name="status" value={form.status} onChange={handleChange} className={selectClass}>
                <option value="pending">Pending</option>
                <option value="in_review">In Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="disbursed">Disbursed</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label className={labelClass}>Remarks</label>
            <textarea name="remarks" value={form.remarks} onChange={handleChange} rows={3} className={inputClass} placeholder="Additional notes..." />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4 border-t border-gray-100">
          <button type="submit" disabled={loading} className="btn-primary px-6 disabled:opacity-60">
            {loading ? 'Saving...' : isEdit ? 'Update Loan' : 'Create Loan'}
          </button>
          <button type="button" onClick={() => navigate('/user/loans')} className="btn-outline px-6">Cancel</button>
        </div>
      </form>
    </div>
  )
}
