// FILE: frontend/src/components/BarcodeInput.jsx

import { useState, useRef } from 'react'
import { ScanBarcode, Loader2 } from 'lucide-react'
import { api } from '../lib/api'
import { Input } from './ui/Modal'

// onFound(product)    — product exists in DB, has quantity from inventory join
// onNotFound(barcode) — barcode not in DB, caller should open Add Product form
export function BarcodeInput({ onFound, onNotFound, disabled }) {
  const [value, setValue]     = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const timerRef              = useRef(null)

  async function lookup(raw) {
    const barcode = raw.trim()
    if (!barcode) return
    setLoading(true)
    setError('')
    try {
      const product = await api.products.getByBarcode(barcode)
      setValue('')
      onFound(product)
    } catch (e) {
      setValue('')
      if (e.message.includes('404') || e.message.toLowerCase().includes('not found')) {
        onNotFound(barcode)
      } else {
        setError('Lookup failed: ' + e.message)
      }
    } finally {
      setLoading(false)
    }
  }

  function handleChange(e) {
    const val = e.target.value
    setValue(val)
    // Barcode scanners emit all characters very quickly then send Enter.
    // Auto-submit after 80 ms of no additional characters for long scan strings.
    clearTimeout(timerRef.current)
    if (val.length > 6 && !val.includes(' ')) {
      timerRef.current = setTimeout(() => lookup(val), 80)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      clearTimeout(timerRef.current)
      lookup(value)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="relative">
        <ScanBarcode size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        <Input
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Scan or type barcode — press Enter"
          disabled={disabled || loading}
          className="pl-8 pr-8 w-full font-mono text-xs"
        />
        {loading && (
          <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}