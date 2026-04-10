// src/pages/Complaints.jsx
import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../lib/api'
import { formatDate } from '../lib/utils'
import {
  StatCard, PageHeader, DataTable, Card, CardHeader, CardTitle, StatusBadge,
} from '../components/ui/index'
import { NewComplaintModal } from '../components/NewComplaintModal'

export default function Complaints() {
  const [complaints, setComplaints] = useState([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showModal, setShowModal] = useState(false)

  useEffect(() => {
    api.complaints.list()
      .then(setComplaints)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  // complaints shape:
  // { complaint_id, complaint_date, purchase_id, supplier_name, product_name,
  //   damaged_quantity, description, status, reported_by_name }

  const filtered = complaints.filter(
    (c) => statusFilter === 'all' || c.status === statusFilter
  )

  const open = complaints.filter((c) => c.status === 'open').length
  const resolved = complaints.filter((c) => c.status === 'resolved').length
  const totalDamaged = complaints.reduce((s, c) => s + (c.damaged_quantity || 0), 0)

  async function resolveComplaint(id) {
    if (!window.confirm('Mark this complaint as resolved?')) return
    try {
      await api.complaints.updateStatus(id, 'resolved')
      setComplaints((prev) => prev.map((c) =>
        c.complaint_id === id ? { ...c, status: 'resolved' } : c
      ))
    } catch (e) {
      alert('Failed: ' + e.message)
    }
  }

  const columns = [
    {
      key: 'complaint_id', label: 'ID', width: 90,
      render: (v) => <span className="font-mono text-xs font-medium">CMP-{String(v).padStart(3, '0')}</span>,
    },
    {
      key: 'complaint_date', label: 'Date', width: 110,
      render: (v) => <span className="text-xs text-gray-400">{formatDate(v)}</span>,
    },
    {
      key: 'purchase_id', label: 'Purchase', width: 100,
      render: (v) => v
        ? <span className="font-mono text-xs text-gray-400">PO-{String(v).padStart(4, '0')}</span>
        : '—',
    },
    { key: 'supplier_name', label: 'Supplier' },
    { key: 'product_name', label: 'Product' },
    {
      key: 'damaged_quantity', label: 'Damaged Qty', width: 110,
      render: (v) => <span className="font-medium text-red-600">{v ?? '—'}</span>,
    },
    {
      key: 'reported_by_name', label: 'Reported By', width: 130,
      render: (v) => <span className="text-gray-500">{v || '—'}</span>,
    },
    {
      key: 'status', label: 'Status', width: 100,
      render: (v) => <StatusBadge status={v} />,
    },
    {
      key: 'complaint_id', label: '', width: 90,
      render: (id, row) =>
        row.status === 'open' ? (
          <button
            onClick={() => resolveComplaint(id)}
            className="text-xs text-green-700 hover:text-green-900 px-2 py-1 rounded border border-green-200 hover:border-green-400 bg-green-50 transition-colors"
          >
            Resolve
          </button>
        ) : null,
    },
  ]

  return (
    <div>
      <PageHeader title="Complaints">
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors"
          onClick={() => setShowModal(true)}
        >
          <Plus size={14} />
          Log Complaint
        </button>
      </PageHeader>

      <div className="grid grid-cols-4 gap-3 mb-5">
        <StatCard label="Total" value={complaints.length} sub="All time" />
        <StatCard label="Open" value={open} sub={open > 0 ? 'Needs attention' : 'All resolved'} />
        <StatCard label="Resolved" value={resolved} sub="Closed" />
        <StatCard label="Damaged Units" value={totalDamaged} sub="Total recorded" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Complaint Log</CardTitle>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-md bg-gray-50 text-gray-700 focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
        </CardHeader>
        {loading ? (
          <p className="px-4 py-10 text-sm text-center text-gray-400">Loading...</p>
        ) : error ? (
          <p className="px-4 py-10 text-sm text-center text-red-500">{error}</p>
        ) : (
          <DataTable columns={columns} data={filtered} emptyMessage="No complaints logged." />
        )}
      </Card>

      <NewComplaintModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => { setShowModal(false); load() }}
        currentUserId={1} // TODO: get from auth session
      />
    </div>
  )
}
