// FILE: frontend/src/components/LineItemsTable.jsx

import { Trash2 } from 'lucide-react'
import { formatCurrency } from '../lib/utils'

// items: [{ product_id, name, barcode, unit_price, quantity, quantity_available? }]
// onChange(newItems)
// showStock: true in sales form to display available quantity and warn on overstock
export function LineItemsTable({ items, onChange, showStock = false }) {
  function updateQty(index, raw) {
    const qty = Math.max(1, parseInt(raw, 10) || 1)
    const next = [...items]
    next[index] = { ...next[index], quantity: qty }
    onChange(next)
  }

  function remove(index) {
    onChange(items.filter((_, i) => i !== index))
  }

  const total = items.reduce((sum, item) => sum + item.quantity * (Number(item.unit_price) || 0), 0)

  if (items.length === 0) {
    return (
      <div className="border border-dashed border-gray-200 rounded-lg py-8 text-center text-sm text-gray-400">
        Scan or enter a barcode above to add items
      </div>
    )
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">Product</th>
            {showStock && (
              <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 w-20">Available</th>
            )}
            <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 w-24">Unit Price</th>
            <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 w-24">Qty</th>
            <th className="px-3 py-2 text-right text-xs font-medium text-gray-500 w-28">Line Total</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => {
            const overStock = showStock && item.quantity_available !== undefined && item.quantity > item.quantity_available
            return (
              <tr key={item.product_id} className="border-b border-gray-100 last:border-0">
                <td className="px-3 py-2.5">
                  <p className="font-medium text-gray-900 text-sm">{item.name}</p>
                  <p className="text-xs text-gray-400 font-mono">{item.barcode || '—'}</p>
                </td>
                {showStock && (
                  <td className="px-3 py-2.5 text-right">
                    <span className={`text-sm font-medium ${
                      item.quantity_available === 0 ? 'text-red-500' :
                      item.quantity_available <= 15 ? 'text-amber-600' : 'text-gray-700'
                    }`}>
                      {item.quantity_available ?? '—'}
                    </span>
                  </td>
                )}
                <td className="px-3 py-2.5 text-right text-gray-600">{formatCurrency(item.unit_price)}</td>
                <td className="px-3 py-2.5">
                  <div className="flex justify-center">
                    <input
                      type="number"
                      min={1}
                      max={showStock ? item.quantity_available : undefined}
                      value={item.quantity}
                      onChange={(e) => updateQty(i, e.target.value)}
                      className={`w-16 text-center px-2 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-gray-400 ${
                        overStock ? 'border-red-400 bg-red-50 text-red-700' : 'border-gray-200'
                      }`}
                    />
                  </div>
                  {overStock && <p className="text-xs text-red-500 text-center mt-0.5">Exceeds stock</p>}
                </td>
                <td className="px-3 py-2.5 text-right font-medium text-gray-800">
                  {formatCurrency(item.quantity * Number(item.unit_price))}
                </td>
                <td className="px-2 py-2.5 text-center">
                  <button onClick={() => remove(i)} className="text-gray-300 hover:text-red-500 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr className="bg-gray-50 border-t border-gray-200">
            <td colSpan={showStock ? 4 : 3} className="px-3 py-2 text-xs font-medium text-gray-500 text-right">
              Total
            </td>
            <td className="px-3 py-2 text-right font-medium text-gray-900">{formatCurrency(total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  )
}