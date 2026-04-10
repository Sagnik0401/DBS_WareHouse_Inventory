// FILE: frontend/src/components/ui/Modal.jsx

import { useEffect } from 'react'
import { X } from 'lucide-react'
import { cn } from '../../lib/utils'

export function Modal({ open, onClose, title, children, width = 'max-w-xl' }) {
  useEffect(() => {
    if (!open) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className={cn('bg-white rounded-xl border border-gray-200 w-full mx-4 flex flex-col max-h-[90vh]', width)}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="text-sm font-medium text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-0.5 rounded">
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  )
}

export function FormField({ label, required, children, error, hint }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-600">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint  && <p className="text-xs text-gray-400">{hint}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  )
}

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        'px-3 py-2 text-sm border border-gray-200 rounded-md bg-white',
        'focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400',
        'placeholder-gray-300 disabled:bg-gray-50 disabled:text-gray-400',
        className
      )}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        'px-3 py-2 text-sm border border-gray-200 rounded-md bg-white',
        'focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400',
        'disabled:bg-gray-50 disabled:text-gray-400',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }) {
  return (
    <textarea
      rows={3}
      className={cn(
        'px-3 py-2 text-sm border border-gray-200 rounded-md bg-white resize-none',
        'focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400',
        'placeholder-gray-300',
        className
      )}
      {...props}
    />
  )
}

export function ModalFooter({ children }) {
  return (
    <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-gray-100 flex-shrink-0">
      {children}
    </div>
  )
}

export function Btn({ variant = 'default', className, loading, children, ...props }) {
  const variants = {
    default: 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50',
    primary: 'bg-gray-900 text-white hover:bg-gray-800 border border-transparent',
    danger:  'bg-red-600 text-white hover:bg-red-700 border border-transparent',
    ghost:   'text-gray-500 hover:text-gray-800 hover:bg-gray-100 border border-transparent',
  }
  return (
    <button
      className={cn(
        'px-3 py-1.5 text-sm rounded-md font-medium transition-colors',
        'disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5',
        variants[variant],
        className
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? <span className="inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" /> : null}
      {children}
    </button>
  )
}