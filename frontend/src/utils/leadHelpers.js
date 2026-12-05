export const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'converted', label: 'Converted' },
  { value: 'lost', label: 'Lost' },
]

export const LEAD_SOURCE_OPTIONS = [
  { value: 'call', label: 'Phone Call' },
  { value: 'walk_in', label: 'Walk In' },
  { value: 'referral', label: 'Referral' },
  { value: 'website', label: 'Website' },
  { value: 'social', label: 'Social Media' },
  { value: 'other', label: 'Other' },
]

export const LEAD_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const statusLabels = Object.fromEntries(LEAD_STATUS_OPTIONS.map((s) => [s.value, s.label]))
const sourceLabels = Object.fromEntries(LEAD_SOURCE_OPTIONS.map((s) => [s.value, s.label]))
const priorityLabels = Object.fromEntries(LEAD_PRIORITY_OPTIONS.map((s) => [s.value, s.label]))

export function leadStatusLabel(status) {
  return statusLabels[status] || status
}

export function leadSourceLabel(source) {
  return sourceLabels[source] || source
}

export function leadPriorityLabel(priority) {
  return priorityLabels[priority] || priority
}

export function leadStatusClass(status) {
  const map = {
    new: 'lead-badge-new',
    contacted: 'lead-badge-contacted',
    qualified: 'lead-badge-qualified',
    converted: 'lead-badge-converted',
    lost: 'lead-badge-lost',
  }
  return map[status] || 'lead-badge-new'
}

export function leadPriorityClass(priority) {
  const map = {
    low: 'badge bg-slate-100 text-slate-700',
    medium: 'badge bg-amber-100 text-amber-800',
    high: 'badge bg-rose-100 text-rose-700',
  }
  return map[priority] || map.medium
}
