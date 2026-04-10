// FILE: frontend/src/components/ProductFormModal.jsx

import { useState, useEffect } from 'react'
import { Modal, FormField, Input, Select, ModalFooter, Btn } from './ui/Modal'
import { api } from '../lib/api'

// mode: 'add' | 'edit'
// product: existing product object (edit mode) or { barcode } (add mode with pre-filled barcode)
export function ProductFormModal({ open, onClose, onSuccess, mode = 'add', product = null }) {
  const [categories, setCategories] = useState([])
  const [name, setName]             = useState('')
  const [barcode, setBarcode]       = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [unitPrice, setUnitPrice]   = useState('')
  const [unitsPerPkg, setUnitsPerPkg] = useState('')
  const [initialQty, setInitialQty] = useState('0')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]           = useState('')

  useEffect(() => {
    if (!open) return
    api.categories.list().then(setCategories).catch(() => {})
    if (product) {
      setName(product.name || '')
      setBarcode(product.barcode || '')
      setCategoryId(product.category_id ? String(product.category_id) : '')
      setUnitPrice(product.unit_price ? String(product.unit_price) : '')
      setUnitsPerPkg(product.units_per_package ? String(product.units_per_package) : '')
      setInitialQty('0')
    }
  }, [open, product])

  function reset() {
    setName(''); setBarcode(''); setCategoryId('')
    setUnitPrice(''); setUnitsPerPkg(''); setInitialQty('0'); setError('')
  }

  function handleClose() { reset(); onClose() }

  async function handleSubmit() {
    setError('')
    if (!name)       return setError('Product name is required.')
    if (!unitPrice || isNaN(Number(unitPrice))) return setError('Valid unit price is required.')

    const body = {
      name,
      barcode:           barcode || null,
      category_id:       categoryId ? Number(categoryId) : null,
      unit_price:        Number(unitPrice),
      units_per_package: unitsPerPkg ? Number(unitsPerPkg) : null,
      initial_quantity:  Number(initialQty) || 0,
    }

    setSubmitting(true)
    try {
      if (mode === 'edit' && product?.product_id) {
        await api.products.update(product.product_id, body)
      } else {
        await api.products.create(body)
      }
      reset()
      onSuccess()
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={mode === 'edit' ? 'Edit Product' : 'Add Product'}
      width="max-w-lg"
    >
      <div className="p-5 flex flex-col gap-4">
        <FormField label="Product Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rice 25kg Bag" />
        </FormField>

        <FormField label="Barcode" hint="Leave blank if no barcode">
          <Input
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="e.g. 8901234567890"
            className="font-mono text-xs"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Category">
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Unit Price (₹)" required>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              placeholder="0.00"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Units per Package">
            <Input
              type="number"
              min="1"
              value={unitsPerPkg}
              onChange={(e) => setUnitsPerPkg(e.target.value)}
              placeholder="e.g. 12"
            />
          </FormField>
          {mode === 'add' && (
            <FormField label="Opening Stock" hint="Initial quantity on hand">
              <Input
                type="number"
                min="0"
                value={initialQty}
                onChange={(e) => setInitialQty(e.target.value)}
                placeholder="0"
              />
            </FormField>
          )}
        </div>

        {error && (
          <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
        )}
      </div>

      <ModalFooter>
        <Btn variant="ghost" onClick={handleClose} disabled={submitting}>Cancel</Btn>
        <Btn variant="primary" onClick={handleSubmit} loading={submitting}>
          {mode === 'edit' ? 'Save Changes' : 'Add Product'}
        </Btn>
      </ModalFooter>
    </Modal>
  )
}