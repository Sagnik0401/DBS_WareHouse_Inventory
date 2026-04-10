// FILE: frontend/src/pages/Purchases.jsx

import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../lib/api'
import { formatCurrency, formatDate } from '../lib/utils'
import { StatCard, PageHeader, DataTable, SearchBar, Card, CardHeader, CardTitle, StatusBadge } from '../components/ui/index'
import { NewPurchaseModal } from '../components/NewPurchaseModal'

// currentUserId is passed from App — will come from auth session later
export default function Purchases({ currentUserId }) {
  const [purchases, setPurchases] = useState([])
  const [search, setSearch]       = useState('')
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [showModal, setShowModal] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try { setPurchases(await api.purchases.list()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = purchases.filter((p) =>
    (p.supplier_name || '').toLowerCase().includes(search.toLowerCase()) ||
    String(p.purchase_id).includes(search)
  )

  const now       = new Date()
  const thisMonth = purchases.filter((p) => {
    const d = new Date(p.purchase_date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const monthTotal     = thisMonth.reduce((s, p) => s + Number(p.total_amount || 0), 0)
  const suppliersUsed  = new Set(thisMonth.map((p) => p.supplier_id)).size
  const withComplaints = purchases.filter((p) => p.has_complaint).length

  const columns = [
    { key: 'purchase_id',   label: 'PO ID',        width: 100, render: (v) => <span className="font-mono text-xs font-medium">PO-{String(v).padStart(4,'0')}</span> },
    { key: 'purchase_date', label: 'Date',          width: 120, render: (v) => <span className="text-xs text-gray-400">{formatDate(v)}</span> },
    { key: 'supplier_name', label: 'Supplier' },
    { key: 'item_count',    label: 'Items',         width: 70 },
    { key: 'total_amount',  label: 'Total',         width: 130, render: (v) => <span className="font-medium">{formatCurrency(v)}</span> },
    { key: 'user_name',     label: 'Processed By',  width: 140 },
    { key: 'has_complaint', label: 'Status',        width: 110, render: (v) => <StatusBadge status={v ? 'Complaint' : 'Received'} /> },
  ]

  return (
    <div>
      <PageHeader title="Purchases">
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors"
          onClick={() => setShowModal(true)}
        >
          <Plus size={14} /> New Purchase
        </button>
      </PageHeader>

      <div className="grid grid-cols-4 gap-3 mb-5">
        <StatCard label="This Month"      value={thisMonth.length}        sub="Purchase orders" />
        <StatCard label="Total Value"     value={formatCurrency(monthTotal)} sub="This month" />
        <StatCard label="Suppliers Used"  value={suppliersUsed}           sub="Active this month" />
        <StatCard label="With Complaints" value={withComplaints}          sub={withComplaints > 0 ? 'Needs review' : 'All clear'} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Purchase Orders</CardTitle>
          <SearchBar value={search} onChange={setSearch} placeholder="Search PO or supplier…" />
        </CardHeader>
        {loading ? (
          <p className="px-4 py-10 text-sm text-center text-gray-400">Loading…</p>
        ) : error ? (
          <p className="px-4 py-10 text-sm text-center text-red-500">{error}</p>
        ) : (
          <DataTable columns={columns} data={filtered} emptyMessage="No purchase orders found." />
        )}
      </Card>

      <NewPurchaseModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => { setShowModal(false); load() }}
        currentUserId={currentUserId}
      />
    </div>
  )
}