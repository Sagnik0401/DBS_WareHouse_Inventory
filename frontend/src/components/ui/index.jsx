// FILE: frontend/src/components/ui/index.jsx

import { cn } from '../../lib/utils'

// ── Status badge ────────────────────────────────────────────
const badgeVariants = {
  success:     'bg-green-50  text-green-800  border border-green-200',
  warning:     'bg-amber-50  text-amber-800  border border-amber-200',
  destructive: 'bg-red-50    text-red-800    border border-red-200',
  info:        'bg-blue-50   text-blue-800   border border-blue-200',
  default:     'bg-gray-100  text-gray-600   border border-gray-200',
}

const autoVariant = {
  'In Stock':     'success',
  'Low Stock':    'warning',
  'Out of Stock': 'destructive',
  'Received':     'success',
  'Complaint':    'destructive',
  'Delivered':    'success',
  'Pending':      'warning',
  'open':         'warning',
  'resolved':     'success',
  'pending':      'info',
  'RETAIL':       'info',
  'WHOLESALE':    'default',
  'INTERNAL':     'default',
  'ADMIN':        'destructive',
  'STAFF':        'default',
}

export function StatusBadge({ status, variant }) {
  const v = variant || autoVariant[status] || 'default'
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium', badgeVariants[v])}>
      {status}
    </span>
  )
}

// ── Stat card ───────────────────────────────────────────────
export function StatCard({ label, value, sub }) {
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-medium text-gray-900">{value ?? '—'}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

// ── Page header ─────────────────────────────────────────────
export function PageHeader({ title, children }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h1 className="text-lg font-medium text-gray-900">{title}</h1>
      <div className="flex items-center gap-2">{children}</div>
    </div>
  )
}

// ── Data table ──────────────────────────────────────────────
export function DataTable({ columns, data, emptyMessage = 'No records found.' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            {columns.map((col) => (
              <th
                key={col.key + (col.label || '')}
                className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wide whitespace-nowrap"
                style={{ width: col.width }}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-gray-400 text-sm">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr key={i} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                {columns.map((col) => (
                  <td key={col.key + (col.label || '')} className="px-4 py-2.5 text-gray-700">
                    {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

// ── Search bar ──────────────────────────────────────────────
export function SearchBar({ value, onChange, placeholder = 'Search...' }) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-48 px-3 py-1.5 text-sm border border-gray-200 rounded-md bg-gray-50
                 focus:outline-none focus:ring-1 focus:ring-gray-400 placeholder-gray-400"
    />
  )
}

// ── Card ────────────────────────────────────────────────────
export function Card({ children, className }) {
  return (
    <div className={cn('bg-white border border-gray-200 rounded-xl overflow-hidden', className)}>
      {children}
    </div>
  )
}

export function CardHeader({ children }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 flex-wrap gap-y-2">
      {children}
    </div>
  )
}

export function CardTitle({ children }) {
  return <h2 className="text-sm font-medium text-gray-900 flex-1">{children}</h2>
}

// ── Loading / error states ──────────────────────────────────
export function LoadingRows({ cols = 5 }) {
  return (
    <>
      {[1, 2, 3].map((i) => (
        <tr key={i} className="border-b border-gray-100">
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-4 py-3">
              <div className="h-3 bg-gray-100 rounded animate-pulse" style={{ width: `${60 + (j * 17) % 40}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function ErrorMessage({ message }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm text-red-500">{message}</p>
    </div>
  )
}