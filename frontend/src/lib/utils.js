// FILE: frontend/src/lib/utils.js

import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount) {
  if (amount === null || amount === undefined) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

export function stockStatus(qty) {
  if (qty === 0)   return { label: 'Out of Stock', color: 'destructive' }
  if (qty <= 15)   return { label: 'Low Stock',    color: 'warning' }
  return               { label: 'In Stock',     color: 'success' }
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}