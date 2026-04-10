// FILE: frontend/src/pages/Inventory.jsx

import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import { formatDate, stockStatus } from '../lib/utils'
import { StatCard, PageHeader, DataTable, SearchBar, Card, CardHeader, CardTitle, StatusBadge } from '../components/ui/index'

export default function Inventory() {
  const [items, setItems]   = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  useEffect(() => {
    api.inventory.list()
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = items.filter((i) => {
    const matchSearch = (i.product_name || '').toLowerCase().includes(search.toLowerCase()) ||
                        (i.barcode || '').includes(search)
    const q = i.quantity
    const matchFilter =
      filter === 'all'     ? true :
      filter === 'out'     ? q === 0 :
      filter === 'low'     ? q > 0 && q <= 15 :
      filter === 'healthy' ? q > 15 : true
    return matchSearch && matchFilter
  })

  const total   = items.reduce((s, i) => s + (i.quantity || 0), 0)
  const out     = items.filter((i) => i.quantity === 0).length
  const low     = items.filter((i) => i.quantity > 0 && i.quantity <= 15).length
  const healthy = items.filter((i) => i.quantity > 15).length

  const columns = [
    { key: 'product_name', label: 'Product',    render: (v) => <span className="font-medium text-gray-900">{v}</span> },
    { key: 'barcode',      label: 'Barcode', width: 160, render: (v) => <span className="font-mono text-xs text-gray-400">{v || '—'}</span> },
    {
      key: 'quantity', label: 'Qty on Hand', width: 110,
      render: (v) => <span className={`text-base font-medium ${v === 0 ? 'text-red-600' : v <= 15 ? 'text-amber-600' : 'text-gray-900'}`}>{v}</span>,
    },
    {
      key: 'quantity', label: 'Status', width: 130,
      render: (v) => <StatusBadge status={stockStatus(v).label} />,
    },
    { key: 'last_purchase_date', label: 'Last Purchase', width: 130, render: (v) => <span className="text-xs text-gray-400">{formatDate(v)}</span> },
    { key: 'last_sale_date',     label: 'Last Sale',     width: 130, render: (v) => <span className="text-xs text-gray-400">{formatDate(v)}</span> },
  ]

  return (
    <div>
      <PageHeader title="Inventory" />

      <div className="grid grid-cols-4 gap-3 mb-5">
        <StatCard label="Total SKUs"     value={items.length}             sub="Products tracked" />
        <StatCard label="Total Units"    value={total.toLocaleString()}   sub="Across all products" />
        <StatCard label="Healthy Stock"  value={healthy}                  sub="Above 15 units" />
        <StatCard label="Out of Stock"   value={out}                      sub={out > 0 ? 'Reorder now' : 'None'} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock Levels</CardTitle>
          <SearchBar value={search} onChange={setSearch} placeholder="Search product or barcode…" />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-gray-200 rounded-md bg-gray-50 text-gray-700 focus:outline-none"
          >
            <option value="all">All</option>
            <option value="healthy">Healthy</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </CardHeader>
        {loading ? (
          <p className="px-4 py-10 text-sm text-center text-gray-400">Loading…</p>
        ) : error ? (
          <p className="px-4 py-10 text-sm text-center text-red-500">{error}</p>
        ) : (
          <DataTable columns={columns} data={filtered} emptyMessage="No inventory records." />
        )}
      </Card>
    </div>
  )
}