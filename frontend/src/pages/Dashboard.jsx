// FILE: frontend/src/pages/Dashboard.jsx

import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { formatCurrency, formatDate, stockStatus } from '../lib/utils'
import { StatCard, StatusBadge } from '../components/ui/index'

export default function Dashboard() {
  const [inventory, setInventory]   = useState([])
  const [purchases, setPurchases]   = useState([])
  const [sales, setSales]           = useState([])
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    Promise.all([
      api.inventory.list(),
      api.purchases.list(),
      api.sales.list(),
      api.complaints.list(),
    ]).then(([inv, pur, sal, com]) => {
      setInventory(inv)
      setPurchases(pur)
      setSales(sal)
      setComplaints(com)
    }).finally(() => setLoading(false))
  }, [])

  const now        = new Date()
  const thisMonth  = (d) => { const x = new Date(d); return x.getMonth() === now.getMonth() && x.getFullYear() === now.getFullYear() }

  const monthSales     = sales.filter((s) => thisMonth(s.sale_date))
  const monthPurchases = purchases.filter((p) => thisMonth(p.purchase_date))
  const openComplaints = complaints.filter((c) => c.status === 'open')
  const lowStock       = inventory.filter((i) => i.quantity > 0 && i.quantity <= 15)
  const outOfStock     = inventory.filter((i) => i.quantity === 0)

  const monthRevenue   = monthSales.reduce((s, x) => s + Number(x.total_amount || 0), 0)
  const monthSpend     = monthPurchases.reduce((s, x) => s + Number(x.total_amount || 0), 0)

  const recentSales     = [...sales].sort((a, b) => new Date(b.sale_date) - new Date(a.sale_date)).slice(0, 5)
  const recentPurchases = [...purchases].sort((a, b) => new Date(b.purchase_date) - new Date(a.purchase_date)).slice(0, 5)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-gray-400">Loading dashboard…</p>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-lg font-medium text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Alerts */}
      {(outOfStock.length > 0 || openComplaints.length > 0) && (
        <div className="flex flex-col gap-2 mb-6">
          {outOfStock.length > 0 && (
            <div className="px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {outOfStock.length} product{outOfStock.length > 1 ? 's are' : ' is'} out of stock — raise a purchase order.
            </div>
          )}
          {lowStock.length > 0 && (
            <div className="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-700">
              {lowStock.length} product{lowStock.length > 1 ? 's are' : ' is'} running low (≤15 units).
            </div>
          )}
          {openComplaints.length > 0 && (
            <div className="px-4 py-2.5 bg-orange-50 border border-orange-200 rounded-lg text-sm text-orange-700">
              {openComplaints.length} open complaint{openComplaints.length > 1 ? 's' : ''} pending resolution.
            </div>
          )}
        </div>
      )}

      {/* KPI grid */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <StatCard label="Sales this month"     value={monthSales.length}           sub="Orders" />
        <StatCard label="Revenue this month"   value={formatCurrency(monthRevenue)} sub="Gross" />
        <StatCard label="Purchases this month" value={monthPurchases.length}        sub="Orders" />
        <StatCard label="Spend this month"     value={formatCurrency(monthSpend)}   sub="Total cost" />
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        <StatCard label="Total SKUs"       value={inventory.length}      sub="Products tracked" />
        <StatCard label="Open Complaints"  value={openComplaints.length} sub={openComplaints.length > 0 ? 'Needs attention' : 'All clear'} />
      </div>

      {/* Recent tables */}
      <div className="grid grid-cols-2 gap-5">
        {/* Recent Sales */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-900">Recent Sales</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">SO</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">Customer</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-400 uppercase tracking-wide">Total</th>
              </tr>
            </thead>
            <tbody>
              {recentSales.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-xs text-gray-400">No sales yet</td></tr>
              ) : recentSales.map((s) => (
                <tr key={s.sale_id} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-500">SO-{String(s.sale_id).padStart(4,'0')}</td>
                  <td className="px-4 py-2.5 text-gray-700">{s.customer_name || <span className="text-gray-400">Walk-in</span>}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-gray-800">{formatCurrency(s.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recent Purchases */}
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-medium text-gray-900">Recent Purchases</p>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">PO</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-400 uppercase tracking-wide">Supplier</th>
                <th className="px-4 py-2 text-right text-xs font-medium text-gray-400 uppercase tracking-wide">Total</th>
              </tr>
            </thead>
            <tbody>
              {recentPurchases.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-xs text-gray-400">No purchases yet</td></tr>
              ) : recentPurchases.map((p) => (
                <tr key={p.purchase_id} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs text-gray-500">PO-{String(p.purchase_id).padStart(4,'0')}</td>
                  <td className="px-4 py-2.5 text-gray-700">{p.supplier_name}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-gray-800">{formatCurrency(p.total_amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}