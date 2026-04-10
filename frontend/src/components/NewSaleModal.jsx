// FILE: frontend/src/components/NewSaleModal.jsx

import { useState, useEffect } from 'react'
import { Modal, FormField, Select, Input, Textarea, ModalFooter, Btn } from './ui/Modal'
import { BarcodeInput } from './BarcodeInput'
import { LineItemsTable } from './LineItemsTable'
import { api } from '../lib/api'
import { today } from '../lib/utils'

const DELIVERY_TYPES = ['RETAIL', 'WHOLESALE', 'INTERNAL']

export function NewSaleModal({ open, onClose, onSuccess, currentUserId }) {
  const [customers, setCustomers]       = useState([])
  const [staffUsers, setStaffUsers]     = useState([])
  const [customerId, setCustomerId]     = useState('')
  const [deliveryType, setDeliveryType] = useState('')
  const [deliveryLocation, setDeliveryLocation] = useState('')
  const [packedBy, setPackedBy]         = useState('')
  const [deliveredBy, setDeliveredBy]   = useState('')
  const [saleDate, setSaleDate]         = useState(today())
  const [items, setItems]               = useState([])
  const [submitting, setSubmitting]     = useState(false)
  const [error, setError]               = useState('')

  useEffect(() => {
    if (!open) return
    Promise.all([
      api.customers.list(),
      api.users.list(),
    ]).then(([c, u]) => {
      setCustomers(c)
      setStaffUsers(u)
    }).catch(() => {})
  }, [open])

  function reset() {
    setCustomerId('')
    setDeliveryType('')
    setDeliveryLocation('')
    setPackedBy('')
    setDeliveredBy('')
    setSaleDate(today())
    setItems([])
    setError('')
  }

  function handleClose() {
    reset()
    onClose()
  }

  function handleProductFound(product) {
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
        product_id:          product.product_id,
        name:                product.name,
        barcode:             product.barcode,
        unit_price:          product.unit_price,
        quantity:            1,
        quantity_available:  product.quantity ?? 0,  // from inventory join in backend
      }]
    })
  }

  function handleProductNotFound(barcode) {
    setError(`Barcode "${barcode}" not found. Add the product first from the Products page.`)
  }

  async function handleSubmit() {
    setError('')
    if (!deliveryType)      return setError('Select a delivery type.')
    if (items.length === 0) return setError('Add at least one item.')

    const overStock = items.find(
      (i) => i.quantity_available !== undefined && i.quantity > i.quantity_available
    )
    if (overStock) return setError(`Quantity for "${overStock.name}" exceeds available stock.`)

    setSubmitting(true)
    try {
      await api.sales.create({
        customer_id:       customerId ? Number(customerId) : null,
        user_id:           currentUserId,
        packed_by:         packedBy    ? Number(packedBy)    : null,
        delivered_by:      deliveredBy ? Number(deliveredBy) : null,
        delivery_type:     deliveryType,
        delivery_location: deliveryLocation || null,
        sale_date:         saleDate,
        items:             items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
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
    <Modal open={open} onClose={handleClose} title="New Sale" width="max-w-2xl">
      <div className="p-5 flex flex-col gap-4">

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Customer" hint="Leave blank for walk-in">
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Walk-in / No customer</option>
              {customers.map((c) => (
                <option key={c.customer_id} value={c.customer_id}>{c.name}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Sale Date" required>
            <Input type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
          </FormField>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Delivery Type" required>
            <Select value={deliveryType} onChange={(e) => setDeliveryType(e.target.value)}>
              <option value="">Select type…</option>
              {DELIVERY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </FormField>
          <FormField label="Delivery Location">
            <Input
              value={deliveryLocation}
              onChange={(e) => setDeliveryLocation(e.target.value)}
              placeholder="Address or area (optional)"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Packed By">
            <Select value={packedBy} onChange={(e) => setPackedBy(e.target.value)}>
              <option value="">Select staff…</option>
              {staffUsers.map((u) => (
                <option key={u.user_id} value={u.user_id}>{u.name} — {u.department_name || u.role}</option>
              ))}
            </Select>
          </FormField>
          <FormField label="Delivered By">
            <Select value={deliveredBy} onChange={(e) => setDeliveredBy(e.target.value)}>
              <option value="">Select staff…</option>
              {staffUsers.map((u) => (
                <option key={u.user_id} value={u.user_id}>{u.name} — {u.department_name || u.role}</option>
              ))}
            </Select>
          </FormField>
        </div>

        <FormField label="Scan / Enter Barcode">
          <BarcodeInput
            onFound={handleProductFound}
            onNotFound={handleProductNotFound}
            disabled={submitting}
          />
        </FormField>

        <LineItemsTable items={items} onChange={setItems} showStock={true} />

        {error && (
          <p className="text-xs text-red-500 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
        )}
      </div>

      <ModalFooter>
        <Btn variant="ghost" onClick={handleClose} disabled={submitting}>Cancel</Btn>
        <Btn variant="primary" onClick={handleSubmit} loading={submitting}>
          Confirm Sale
        </Btn>
      </ModalFooter>
    </Modal>
  )
}