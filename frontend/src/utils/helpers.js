export function formatCurrency(amount) {
  if (!amount && amount !== 0) return '-'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getStatusBadgeClass(status) {
  const map = {
    pending: 'badge-pending',
    approved: 'badge-approved',
    rejected: 'badge-rejected',
    in_review: 'badge-review',
    disbursed: 'badge-disbursed',
    closed: 'badge-closed',
  }
  return map[status] || 'badge-pending'
}

export function getStatusLabel(status) {
  const map = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
    in_review: 'In Review',
    disbursed: 'Disbursed',
    closed: 'Closed',
  }
  return map[status] || status
}

export function getProductLabel(product) {
  const map = {
    home_loan: 'Home Loan',
    personal_loan: 'Personal Loan',
    business_loan: 'Business Loan',
    car_loan: 'Car Loan',
    education_loan: 'Education Loan',
    gold_loan: 'Gold Loan',
    mortgage_loan: 'Mortgage Loan',
    other: 'Other',
  }
  return map[product] || product
}

export function downloadBlob(blob, filename) {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}
