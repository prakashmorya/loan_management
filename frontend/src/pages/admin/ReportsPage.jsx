import { useMemo, useState } from 'react'
import {
  BarChart3, Building2, Calendar, CheckCircle2, ChevronDown, ChevronRight,
  ChevronUp, Download, FileSpreadsheet, FileText, Filter, Layers, Loader2,
  RotateCcw, Search, SlidersHorizontal, Sparkles, Target, Users, X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { reportAPI } from '../../services/api'
import { downloadBlob, formatDate } from '../../utils/helpers'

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

const LOAN_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'in_review', label: 'In Review' },
  { value: 'disbursed', label: 'Disbursed' },
  { value: 'closed', label: 'Closed' },
]

const LOAN_SOURCING_OPTIONS = [
  { value: 'direct', label: 'Direct' },
  { value: 'dsa', label: 'DSA' },
  { value: 'reference', label: 'Reference' },
  { value: 'online', label: 'Online' },
  { value: 'other', label: 'Other' },
]

const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'converted', label: 'Converted' },
  { value: 'lost', label: 'Lost' },
]

const LEAD_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const LEAD_SOURCE_OPTIONS = [
  { value: 'call', label: 'Phone Call' },
  { value: 'walk_in', label: 'Walk In' },
  { value: 'referral', label: 'Referral' },
  { value: 'website', label: 'Website' },
  { value: 'social', label: 'Social Media' },
  { value: 'other', label: 'Other' },
]

const ROLE_OPTIONS = [
  { value: 'employee', label: 'Employee' },
  { value: 'telecaller', label: 'Telecaller' },
  { value: 'admin', label: 'Admin' },
  { value: 'super_admin', label: 'Super Admin' },
]

const ACCOUNT_STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

const INSTITUTION_TYPE_OPTIONS = [
  { value: 'bank', label: 'Bank' },
  { value: 'nbfc', label: 'NBFC' },
]

const ASSIGNMENT_OPTIONS = [
  { value: 'assigned', label: 'Assigned' },
  { value: 'unassigned', label: 'Unassigned' },
]

const REPORTS = [
  {
    type: 'loans',
    title: 'Loans Report',
    description: 'Full loan pipeline with customer, lender, product, amount and status details.',
    icon: FileSpreadsheet,
    accent: 'indigo',
    filters: [
      { key: 'status', label: 'Loan status', options: LOAN_STATUS_OPTIONS },
      { key: 'product', label: 'Product', options: PRODUCT_OPTIONS },
      { key: 'sourcing', label: 'Sourcing', options: LOAN_SOURCING_OPTIONS },
    ],
    columns: ['S.No', 'Login Date', 'Customer', 'Mobile', 'Bank / NBFC', 'Product', 'Amount', 'Tenure', 'Rate', 'CIBIL', 'Status', 'Sourcing', 'Created By'],
  },
  {
    type: 'leads',
    title: 'Leads Report',
    description: 'Lead pipeline with contact details, source, priority, owner and assignment.',
    icon: Target,
    accent: 'violet',
    filters: [
      { key: 'status', label: 'Lead status', options: LEAD_STATUS_OPTIONS },
      { key: 'priority', label: 'Priority', options: LEAD_PRIORITY_OPTIONS },
      { key: 'product', label: 'Product', options: PRODUCT_OPTIONS },
      { key: 'source', label: 'Source', options: LEAD_SOURCE_OPTIONS },
      { key: 'assignment', label: 'Assignment', options: ASSIGNMENT_OPTIONS },
    ],
    columns: ['Customer', 'Mobile', 'Email', 'Location', 'Product', 'Amount', 'Source', 'Priority', 'Status', 'Assigned To', 'Created By', 'Created At'],
  },
  {
    type: 'users',
    title: 'Users Report',
    description: 'Team directory with roles, account status and lead workload counts.',
    icon: Users,
    accent: 'emerald',
    filters: [
      { key: 'role', label: 'Role', options: ROLE_OPTIONS },
      { key: 'is_active', label: 'Account status', options: ACCOUNT_STATUS_OPTIONS },
    ],
    columns: ['Name', 'Email', 'Phone', 'Role', 'Status', 'Leads Created', 'Assigned Leads', 'Created At'],
  },
  {
    type: 'institutions',
    title: 'Banks & NBFCs Report',
    description: 'Lending partner directory with contact details and active loan volume.',
    icon: Building2,
    accent: 'amber',
    filters: [
      { key: 'institution_type', label: 'Partner type', options: INSTITUTION_TYPE_OPTIONS },
      { key: 'is_active', label: 'Status', options: ACCOUNT_STATUS_OPTIONS },
    ],
    columns: ['Name', 'Type', 'Contact Person', 'Email', 'Phone', 'Address', 'Active Loans', 'Status', 'Created At'],
  },
]

const REPORT_TYPES_BY_SCOPE = {
  admin: ['loans', 'leads', 'users', 'institutions'],
  employee: ['loans', 'leads'],
  telecaller: ['leads'],
}

const SCOPE_COPY = {
  admin: {
    eyebrow: 'Report studio',
    title: 'Reports & Analytics',
    description:
      'Choose a report, narrow it down with filters, and export a company-branded Excel or PDF file with summary metrics and clean tables.',
  },
  employee: {
    eyebrow: 'My report studio',
    title: 'My Reports',
    description:
      'Export the loans you created and the leads assigned to you. Filters and branding work exactly like the admin report studio.',
  },
  telecaller: {
    eyebrow: 'My report studio',
    title: 'My Reports',
    description:
      'Export the leads you captured with filters and a company-branded Excel or PDF file containing summary metrics.',
  },
}

const ACCENTS = {
  indigo: {
    icon: 'bg-indigo-50 text-indigo-600',
    badge: 'bg-indigo-50 text-indigo-700',
    bar: 'from-indigo-500 to-violet-600',
  },
  violet: {
    icon: 'bg-violet-50 text-violet-600',
    badge: 'bg-violet-50 text-violet-700',
    bar: 'from-violet-500 to-fuchsia-600',
  },
  emerald: {
    icon: 'bg-emerald-50 text-emerald-600',
    badge: 'bg-emerald-50 text-emerald-700',
    bar: 'from-emerald-500 to-teal-600',
  },
  amber: {
    icon: 'bg-amber-50 text-amber-600',
    badge: 'bg-amber-50 text-amber-700',
    bar: 'from-amber-500 to-orange-600',
  },
}

const PRESETS = [
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: 'year', label: 'This year' },
]

const INITIAL_FILTERS = {
  q: '',
  date_from: '',
  date_to: '',
  status: '',
  product: '',
  sourcing: '',
  role: '',
  is_active: '',
  institution_type: '',
  priority: '',
  source: '',
  assignment: '',
}

function labelFor(options, value) {
  return options.find((option) => option.value === value)?.label || value
}

function isoDate(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

function getPresetRange(key) {
  const today = new Date()
  const to = isoDate(today)

  if (key === '7d') {
    const from = new Date(today)
    from.setDate(today.getDate() - 6)
    return { from: isoDate(from), to }
  }
  if (key === '30d') {
    const from = new Date(today)
    from.setDate(today.getDate() - 29)
    return { from: isoDate(from), to }
  }
  if (key === 'year') {
    return { from: isoDate(new Date(today.getFullYear(), 0, 1)), to }
  }
  return { from: '', to: '' }
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div>
      <label className="report-label">{label}</label>
      <div className="relative">
        <select
          className="report-input appearance-none pr-10"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">All</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
    </div>
  )
}

export default function ReportsPage({ scope = 'admin' }) {
  const allowedTypes = REPORT_TYPES_BY_SCOPE[scope] || REPORT_TYPES_BY_SCOPE.admin
  const reports = useMemo(
    () => REPORTS.filter((report) => allowedTypes.includes(report.type)),
    [allowedTypes],
  )
  const copy = SCOPE_COPY[scope] || SCOPE_COPY.admin
  const [activeType, setActiveType] = useState(() => allowedTypes[0])
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [exporting, setExporting] = useState('')
  const [showAllColumns, setShowAllColumns] = useState(false)

  const activeReport = useMemo(
    () => reports.find((report) => report.type === activeType) || reports[0],
    [reports, activeType],
  )
  const accent = ACCENTS[activeReport.accent]

  const activePreset = useMemo(() => {
    if (!filters.date_from && !filters.date_to) return 'all'
    const match = PRESETS.find((preset) => {
      const range = getPresetRange(preset.key)
      return range.from === filters.date_from && range.to === filters.date_to
    })
    return match?.key || ''
  }, [filters.date_from, filters.date_to])

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const selectReport = (type) => {
    if (type === activeType) return
    setActiveType(type)
    setShowAllColumns(false)
    setFilters((current) => ({
      ...current,
      status: '',
      product: '',
      sourcing: '',
      role: '',
      is_active: '',
      institution_type: '',
      priority: '',
      source: '',
      assignment: '',
    }))
  }

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS)
    setShowAllColumns(false)
  }

  const applyPreset = (key) => {
    if (key === 'all') {
      setFilters((current) => ({ ...current, date_from: '', date_to: '' }))
      return
    }
    const range = getPresetRange(key)
    setFilters((current) => ({ ...current, date_from: range.from, date_to: range.to }))
  }

  const activeChips = useMemo(() => {
    const chips = []
    if (filters.q) chips.push({ key: 'q', label: `Search: ${filters.q}` })
    if (filters.date_from) chips.push({ key: 'date_from', label: `From: ${formatDate(filters.date_from)}` })
    if (filters.date_to) chips.push({ key: 'date_to', label: `To: ${formatDate(filters.date_to)}` })
    activeReport.filters.forEach((filter) => {
      if (filters[filter.key]) {
        chips.push({ key: filter.key, label: `${filter.label}: ${labelFor(filter.options, filters[filter.key])}` })
      }
    })
    return chips
  }, [filters, activeReport])

  const handleExport = async (report, format) => {
    const relevantKeys = ['q', 'date_from', 'date_to', ...report.filters.map((filter) => filter.key)]
    const params = Object.fromEntries(
      Object.entries(filters).filter(
        ([key, value]) => relevantKeys.includes(key) && value !== '' && value !== null && value !== undefined,
      ),
    )
    setExporting(`${report.type}:${format}`)
    try {
      const response = format === 'excel'
        ? await reportAPI.exportExcel(report.type, params)
        : await reportAPI.exportPDF(report.type, params)
      const extension = format === 'excel' ? 'xlsx' : 'pdf'
      downloadBlob(response.data, `${report.type}_report_${Date.now()}.${extension}`)
      toast.success(`${report.title} downloaded as ${format === 'excel' ? 'Excel' : 'PDF'}`)
    } catch {
      toast.error('Failed to export report. Please check the filters and try again.')
    } finally {
      setExporting('')
    }
  }

  const isIdle = exporting === ''
  const visibleColumns = showAllColumns ? activeReport.columns : activeReport.columns.slice(0, 8)

  return (
    <div className="space-y-6 report-theme">
      <section className="report-hero">
        <div className="report-hero-grid" />
        <div className="relative z-10 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-center">
          <div>
            <div className="report-brand mb-5">
              <div className="report-brand-icon">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">LoanManage</p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-indigo-200">Management System</p>
              </div>
            </div>

            <span className="report-hero-eyebrow">
              <Sparkles className="h-3.5 w-3.5" /> {copy.eyebrow}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">{copy.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100">
              {copy.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="report-hero-tag">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel workbook
              </span>
              <span className="report-hero-tag">
                <FileText className="h-3.5 w-3.5" /> PDF report
              </span>
              <span className="report-hero-tag">
                <CheckCircle2 className="h-3.5 w-3.5" /> Company branded
              </span>
            </div>
          </div>

          <div className="report-hero-snapshot">
            <p className="report-snapshot-label">Export snapshot</p>
            <div className="report-snapshot-grid">
              <div className="report-snapshot-stat">
                <p className="report-snapshot-value">{reports.length}</p>
                <p className="report-snapshot-caption">Reports</p>
              </div>
              <div className="report-snapshot-stat">
                <p className="report-snapshot-value">{reports.reduce((total, report) => total + report.columns.length, 0)}</p>
                <p className="report-snapshot-caption">Columns</p>
              </div>
              <div className="report-snapshot-stat">
                <p className="report-snapshot-value">2</p>
                <p className="report-snapshot-caption">Formats</p>
              </div>
            </div>
            <div className="report-snapshot-footer">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              Filters, summary metrics and page numbers included
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="report-library">
          <div className="report-library-header">
            <div className="report-library-title-icon">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Report library</h2>
              <p className="text-xs text-slate-500">Choose what you want to export</p>
            </div>
          </div>

          <div className="flex-1 space-y-2">
            {reports.map((report) => {
              const reportAccent = ACCENTS[report.accent]
              const active = report.type === activeType
              return (
                <button
                  key={report.type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectReport(report.type)}
                  className={`report-library-item ${active ? 'report-library-item-active' : ''}`}
                >
                  {active && (
                    <span className={`absolute bottom-4 left-0 top-4 w-1 rounded-r-full bg-gradient-to-b ${reportAccent.bar}`} />
                  )}
                  <span className={`report-library-icon ${reportAccent.icon}`}>
                    <report.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="block truncate text-sm font-semibold text-slate-800">{report.title}</span>
                      <span className="report-library-columns">{report.columns.length}</span>
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-500">{report.description}</span>
                  </span>
                  <ChevronRight className={`mt-2 h-4 w-4 flex-shrink-0 ${active ? 'text-indigo-500' : 'text-slate-300'}`} />
                </button>
              )
            })}
          </div>

          <div className="report-library-footer">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Download className="h-4 w-4 text-indigo-500" /> Two formats per report
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Every export includes the company header, applied filters and summary metrics.
            </p>
          </div>
        </aside>

        <div className="report-studio">
          <div className="report-studio-header">
            <div className="flex items-start gap-4">
              <div className={`report-studio-icon ${accent.icon}`}>
                <activeReport.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="report-kicker">Selected report</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{activeReport.title}</h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500">{activeReport.description}</p>
              </div>
            </div>
            <span className={`report-column-badge ${accent.badge}`}>
              {activeReport.columns.length} columns
            </span>
          </div>

          <div className="space-y-5 p-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="report-section-title">
                  <Filter className="h-4 w-4 text-indigo-500" /> Filter records
                </h3>
                <button type="button" onClick={resetFilters} className="report-reset-link">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset all
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('all')}
                  className={`report-preset ${activePreset === 'all' ? 'report-preset-active' : ''}`}
                >
                  All time
                </button>
                {PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => applyPreset(preset.key)}
                    className={`report-preset ${activePreset === preset.key ? 'report-preset-active' : ''}`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <div>
                <label className="report-label">Created from</label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    className="report-input pl-10"
                    value={filters.date_from}
                    onChange={(event) => updateFilter('date_from', event.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="report-label">Created to</label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    className="report-input pl-10"
                    value={filters.date_to}
                    onChange={(event) => updateFilter('date_to', event.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="report-label">Search</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    className="report-input pl-10"
                    placeholder="Customer, email, phone..."
                    value={filters.q}
                    onChange={(event) => updateFilter('q', event.target.value)}
                  />
                </div>
              </div>
            </div>

            {activeReport.filters.length > 0 && (
              <div className="report-subpanel">
                <p className="report-subpanel-title">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Refine this report
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {activeReport.filters.map((filter) => (
                    <FilterSelect
                      key={filter.key}
                      label={filter.label}
                      value={filters[filter.key]}
                      options={filter.options}
                      onChange={(value) => updateFilter(filter.key, value)}
                    />
                  ))}
                </div>
              </div>
            )}

            <div className="report-columns-box">
              <div className="report-columns-header">
                <div>
                  <h3 className="report-section-title">
                    <Layers className="h-4 w-4 text-indigo-500" /> Columns in this export
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">Included in both Excel and PDF files.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAllColumns((value) => !value)}
                  className="report-columns-toggle"
                >
                  {showAllColumns ? 'Show less' : `Show all ${activeReport.columns.length}`}
                  {showAllColumns
                    ? <ChevronUp className="h-3.5 w-3.5" />
                    : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {visibleColumns.map((column) => (
                  <span key={column} className="report-column-chip">{column}</span>
                ))}
                {!showAllColumns && activeReport.columns.length > 8 && (
                  <span className="report-column-chip">+{activeReport.columns.length - 8} more</span>
                )}
              </div>
            </div>

            <div className="report-active-filter-bar">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                <Filter className="h-3.5 w-3.5" /> Active filters
              </span>
              {activeChips.length === 0 && (
                <span className="text-xs text-slate-400">No filters — all records will be exported.</span>
              )}
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => updateFilter(chip.key, '')}
                  className="report-filter-chip"
                  title={`Remove ${chip.label}`}
                >
                  {chip.label}
                  <X className="h-3 w-3 opacity-60" />
                </button>
              ))}
              {activeChips.length > 0 && (
                <button type="button" onClick={resetFilters} className="ml-auto text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div className="report-export-bar">
            <div className="flex items-start gap-3">
              <div className="report-export-copy-icon">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Ready to export</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeChips.length === 0
                    ? 'All records included'
                    : `${activeChips.length} filter${activeChips.length === 1 ? '' : 's'} applied`}
                  {' '}· {activeReport.columns.length} columns · company-branded
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => handleExport(activeReport, 'excel')}
                disabled={!isIdle}
                className="report-export-btn report-export-excel"
              >
                {exporting === `${activeReport.type}:excel`
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <FileSpreadsheet className="h-4 w-4" />}
                Export Excel
              </button>
              <button
                type="button"
                onClick={() => handleExport(activeReport, 'pdf')}
                disabled={!isIdle}
                className="report-export-btn report-export-pdf"
              >
                {exporting === `${activeReport.type}:pdf`
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : <FileText className="h-4 w-4" />}
                Export PDF
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
