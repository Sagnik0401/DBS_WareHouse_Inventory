// FILE: frontend/src/components/NewPurchaseModal.jsx

import { useState, useEffect } from 'react'
import { Modal, FormField, Select, Input, ModalFooter, Btn } from './ui/Modal'
import { BarcodeInput } from './BarcodeInput'
import { LineItemsTable } from './LineItemsTable'
import { api } from '../lib/api'
import { today } from '../lib/utils'

export function NewPurchaseModal({ open, onClose, onSuccess, currentUserId }) {
  const [suppliers, setSuppliers]       = useState([])
  const [supplierId, setSupplierId]     = useState('')
  const [purchaseDate, setPurchaseDate] = useState(today())
  const [items, setItems]               = useState([])
  const [submitting, setSubmitting]     = useState(false)
  const [error, setError]               = useState('')

  useEffect(() => {
    if (!open) return
    api.suppliers.list().then(setSuppliers).catch(() => {})
  }, [open])

  function reset() {
    setSupplierId('')
    setPurchaseDate(today())
    setItems([])
    setError('')
  }

  function handleClose() {
    reset()
    onClose()
  }

  function handleProductFound(product) {
    // product includes quantity from inventory join
    setItems((prev) => {
      const exists = prev.find((i) => i.product_id === product.product_id)
      if (exists) {
        return prev.map((i) =>
          i.product_id === product.product_id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        )
      }
      return [...prev, {
        product_id: product.product_id,
        name:       product.name,
        barcode:    product.barcode,
        unit_price: product.unit_price,
        quantity:   1,
      }]
    })
  }

  function handleProductNotFound(barcode) {
    setError(`Barcode "${barcode}" not found. Add the product first from the Products page.`)
  }

  async function handleSubmit() {
    setError('')
    if (!supplierId)       return setError('Select a supplier.')
    if (items.length === 0) return setError('Add at least one item.')

    setSubmitting(true)
    try {
      await api.purchases.create({
        supplier_id:   Number(supplierId),
        user_id:       currentUserId,
        purchase_date: purchaseDate,
        items:         items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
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
    <Modal open={open} onClose={handleClose} title="New Purchase Order" width="max-w-2xl">
      <div className="p-5 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Supplier" required>
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Select supplier…</option>
              {suppliers.map((s) => (
                <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Purchase Date" required>
            <Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </FormField>
        </div>

        <FormField label="Scan / Enter Barcode">
          <BarcodeInput
            onFound={handleProductFound}
            onNotFound={handleProductNotFound}
            disabled={submitting}
          />
        </FormField>

        <LineItemsTable items={items} onChange={setItems} showStock={false} />

        {error && <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
      </div>

      <ModalFooter>
        <Btn variant="ghost" onClick={handleClose} disabled={submitting}>Cancel</Btn>
        <Btn variant="primary" onClick={handleSubmit} loading={submitting}>
          Submit Purchase
        </Btn>
      </ModalFooter>
    </Modal>
  )
}