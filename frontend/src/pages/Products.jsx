// FILE: frontend/src/pages/Products.jsx

import { useState, useEffect } from 'react'
import { Plus, ScanBarcode } from 'lucide-react'
import { api } from '../lib/api'
import { formatCurrency, stockStatus } from '../lib/utils'
import { StatCard, PageHeader, DataTable, SearchBar, Card, CardHeader, CardTitle, StatusBadge } from '../components/ui/index'
import { ProductFormModal } from '../components/ProductFormModal'

export default function Products() {
  const [products, setProducts]       = useState([])
  const [inventory, setInventory]     = useState({})
  const [search, setSearch]           = useState('')
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState(null)
  const [showAdd, setShowAdd]         = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [newBarcode, setNewBarcode]   = useState(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [prods, inv] = await Promise.all([api.products.list(), api.inventory.list()])
      setProducts(prods)
      const map = {}
      inv.forEach((i) => { map[i.product_id] = i.quantity })
      setInventory(map)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.barcode || '').includes(search)
  )

  const inStock  = products.filter((p) => (inventory[p.product_id] || 0) > 15).length
  const low      = products.filter((p) => { const q = inventory[p.product_id] || 0; return q > 0 && q <= 15 }).length
  const out      = products.filter((p) => (inventory[p.product_id] || 0) === 0).length

  const columns = [
    { key: 'name',            label: 'Product',    render: (v) => <span className="font-medium text-gray-900">{v}</span> },
    { key: 'barcode',         label: 'Barcode', width: 160, render: (v) => <span className="font-mono text-xs text-gray-400">{v || '—'}</span> },
    { key: 'category_name',   label: 'Category', width: 120 },
    { key: 'unit_price',      label: 'Unit Price', width: 110, render: (v) => formatCurrency(v) },
    { key: 'units_per_package', label: 'Units/Pkg', width: 90 },
    {
      key: 'product_id', label: 'Stock', width: 80,
      render: (id) => {
        const qty = inventory[id] ?? '—'
        if (qty === '—') return <span className="text-gray-400">—</span>
        return <span className={`font-medium ${qty === 0 ? 'text-red-600' : qty <= 15 ? 'text-amber-600' : 'text-gray-900'}`}>{qty}</span>
      },
    },
    {
      key: 'product_id', label: 'Status', width: 120,
      render: (id) => {
        const qty = inventory[id]
        if (qty === undefined) return null
        return <StatusBadge status={stockStatus(qty).label} />
      },
    },
    {
      key: 'product_id', label: '', width: 60,
      render: (id, row) => (
        <button
          onClick={() => setEditProduct(row)}
          className="text-xs text-gray-400 hover:text-gray-700 px-2 py-1 rounded border border-gray-200 hover:border-gray-300 transition-colors"
        >
          Edit
        </button>
      ),
    },
  ]

  return (
    <div>
      <PageHeader title="Products">
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors"
          onClick={() => setShowAdd(true)}
        >
          <Plus size={14} /> Add Product
        </button>
      </PageHeader>

      <div className="grid grid-cols-4 gap-3 mb-5">
        <StatCard label="Total Products" value={products.length} sub={`${new Set(products.map(p=>p.category_id)).size} categories`} />
        <StatCard label="In Stock"       value={inStock}         sub="Healthy levels" />
        <StatCard label="Low Stock"      value={low}             sub="Needs reorder" />
        <StatCard label="Out of Stock"   value={out}             sub={out > 0 ? 'Action required' : 'All good'} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Master</CardTitle>
          <SearchBar value={search} onChange={setSearch} placeholder="Search name or barcode…" />
        </CardHeader>
        {loading ? (
          <p className="px-4 py-10 text-sm text-center text-gray-400">Loading…</p>
        ) : error ? (
          <p className="px-4 py-10 text-sm text-center text-red-500">{error}</p>
        ) : (
          <DataTable columns={columns} data={filtered} emptyMessage="No products found." />
        )}
      </Card>

      <ProductFormModal
        open={showAdd || !!newBarcode}
        onClose={() => { setShowAdd(false); setNewBarcode(null) }}
        onSuccess={() => { setShowAdd(false); setNewBarcode(null); load() }}
        mode="add"
        product={newBarcode ? { barcode: newBarcode } : null}
      />

      <ProductFormModal
        open={!!editProduct}
        onClose={() => setEditProduct(null)}
        onSuccess={() => { setEditProduct(null); load() }}
        mode="edit"
        product={editProduct}
      />
    </div>
  )
}