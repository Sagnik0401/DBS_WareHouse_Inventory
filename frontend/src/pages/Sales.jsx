// FILE: frontend/src/pages/Sales.jsx

import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import { api } from '../lib/api'
import { formatCurrency, formatDate } from '../lib/utils'
import { StatCard, PageHeader, DataTable, SearchBar, Card, CardHeader, CardTitle, StatusBadge } from '../components/ui/index'
import { NewSaleModal } from '../components/NewSaleModal'

export default function Sales({ currentUserId }) {
  const [sales, setSales]         = useState([])
  const [search, setSearch]       = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)
  const [showModal, setShowModal] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try { setSales(await api.sales.list()) }
    catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = sales.filter((s) => {
    const matchSearch =
      (s.customer_name || '').toLowerCase().includes(search.toLowerCase()) ||
      String(s.sale_id).includes(search)
    const matchType = typeFilter === 'all' || s.delivery_type === typeFilter
    return matchSearch && matchType
  })

  const now       = new Date()
  const thisMonth = sales.filter((s) => {
    const d = new Date(s.sale_date)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })
  const revenue   = thisMonth.reduce((sum, s) => sum + Number(s.total_amount || 0), 0)
  const wholesale = thisMonth.filter((s) => s.delivery_type === 'WHOLESALE').length
  const retail    = thisMonth.filter((s) => s.delivery_type === 'RETAIL').length

  const columns = [
    { key: 'sale_id',           label: 'SO ID',        width: 100, render: (v) => <span className="font-mono text-xs font-medium">SO-{String(v).padStart(4,'0')}</span> },
    { key: 'sale_date',         label: 'Date',          width: 120, render: (v) => <span className="text-xs text-gray-400">{formatDate(v)}</span> },
    { key: 'customer_name',     label: 'Customer',      render: (v) => v || <span className="text-gray-400">Walk-in</span> },
    { key: 'item_count',        label: 'Items',         width: 70 },
    { key: 'total_amount',      label: 'Total',         width: 130, render: (v) => <span className="font-medium">{formatCurrency(v)}</span> },
    { key: 'delivery_type',     label: 'Type',          width: 100, render: (v) => v ? <StatusBadge status={v} /> : '—' },
    { key: 'delivered_by_name', label: 'Delivered By',  width: 130, render: (v) => <span className="text-gray-500">{v || '—'}</span> },
  ]

  return (
    <div>
      <PageHeader title="Sales">
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors"
          onClick={() => setShowModal(true)}
        >
          <Plus size={14} /> New Sale
        </button>
      </PageHeader>

      <div className="grid grid-cols-4 gap-3 mb-5">
        <StatCard label="This Month"  value={thisMonth.length}        sub="Sales orders" />
        <StatCard label="Revenue"     value={formatCurrency(revenue)} sub="This month" />
        <StatCard label="Wholesale"   value={wholesale}               sub="Orders" />
        <StatCard label="Retail"      value={retail}                  sub="Orders" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales Orders</CardTitle>
          <SearchBar value={search} onChange={setSearch} placeholder="Search SO or customer…" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-md bg-gray-50 text-gray-700 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="RETAIL">Retail</option>
            <option value="WHOLESALE">Wholesale</option>
            <option value="INTERNAL">Internal</option>
          </select>
        </CardHeader>
        {loading ? (
          <p className="px-4 py-10 text-sm text-center text-gray-400">Loading…</p>
        ) : error ? (
          <p className="px-4 py-10 text-sm text-center text-red-500">{error}</p>
        ) : (
          <DataTable columns={columns} data={filtered} emptyMessage="No sales orders found." />
        )}
      </Card>

      <NewSaleModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => { setShowModal(false); load() }}
        currentUserId={currentUserId}
      />
    </div>
  )
}