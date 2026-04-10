// FILE: frontend/src/components/NewComplaintModal.jsx

import { useState, useEffect } from 'react'
import { Modal, FormField, Select, Input, Textarea, ModalFooter, Btn } from './ui/Modal'
import { api } from '../lib/api'
import { today } from '../lib/utils'

export function NewComplaintModal({ open, onClose, onSuccess, currentUserId }) {
  const [suppliers, setSuppliers]   = useState([])
  const [purchases, setPurchases]   = useState([])
  const [products, setProducts]     = useState([])

  const [supplierId, setSupplierId]   = useState('')
  const [purchaseId, setPurchaseId]   = useState('')
  const [productId, setProductId]     = useState('')
  const [damagedQty, setDamagedQty]   = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting]   = useState(false)
  const [error, setError]             = useState('')

  useEffect(() => {
    if (!open) return
    Promise.all([
      api.suppliers.list(),
      api.purchases.list(),
      api.products.list(),
    ]).then(([s, p, pr]) => {
      setSuppliers(s)
      setPurchases(p)
      setProducts(pr)
    }).catch(() => {})
  }, [open])

  function reset() {
    setSupplierId(''); setPurchaseId(''); setProductId('')
    setDamagedQty(''); setDescription(''); setError('')
  }

  function handleClose() { reset(); onClose() }

  async function handleSubmit() {
    setError('')
    if (!supplierId && !purchaseId) return setError('Select a supplier or a purchase order.')

    setSubmitting(true)
    try {
      await api.complaints.create({
        supplier_id:      supplierId  ? Number(supplierId)  : null,
        purchase_id:      purchaseId  ? Number(purchaseId)  : null,
        product_id:       productId   ? Number(productId)   : null,
        reported_by:      currentUserId,
        damaged_quantity: damagedQty ? Number(damagedQty) : null,
        description:      description || null,
      })
      reset()
      onSuccess()
    } catch (e) {
      setError(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal open={open} onClose={handleClose} title="Log Complaint" width="max-w-lg">
      <div className="p-5 flex flex-col gap-4">

        <FormField label="Supplier">
          <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">Select supplier…</option>
            {suppliers.map((s) => (
              <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
            ))}
          </Select>
        </FormField>

        <FormField label="Purchase Order" hint="Link to a specific purchase if applicable">
          <Select value={purchaseId} onChange={(e) => setPurchaseId(e.target.value)}>
            <option value="">No specific PO</option>
            {purchases.map((p) => (
              <option key={p.purchase_id} value={p.purchase_id}>
                PO-{String(p.purchase_id).padStart(4, '0')} — {p.supplier_name} — {p.purchase_date}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Product" hint="Which product was affected?">
          <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">Select product…</option>
            {products.map((p) => (
              <option key={p.product_id} value={p.product_id}>{p.name}</option>
            ))}
          </Select>
        </FormField>

        <FormField label="Damaged Quantity">
          <Input
            type="number"
            min="0"
            value={damagedQty}
            onChange={(e) => setDamagedQty(e.target.value)}
            placeholder="Number of damaged units"
          />
        </FormField>

        <FormField label="Description">
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue…"
          />
        </FormField>

        {error && (
          <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
        )}
      </div>

      <ModalFooter>
        <Btn variant="ghost" onClick={handleClose} disabled={submitting}>Cancel</Btn>
        <Btn variant="primary" onClick={handleSubmit} loading={submitting}>Submit Complaint</Btn>
      </ModalFooter>
    </Modal>
  )
}