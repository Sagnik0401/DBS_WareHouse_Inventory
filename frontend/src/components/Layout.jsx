// FILE: frontend/src/components/Layout.jsx

import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard, LayoutGrid, Package,
  TruckIcon, ShoppingCart, AlertCircle,
} from 'lucide-react'

const navGroups = [
  {
    label: 'Overview',
    items: [
      { label: 'Dashboard',  to: '/',           icon: LayoutDashboard },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { label: 'Products',   to: '/products',   icon: LayoutGrid },
      { label: 'Inventory',  to: '/inventory',  icon: Package },
    ],
  },
  {
    label: 'Transactions',
    items: [
      { label: 'Purchases',  to: '/purchases',  icon: TruckIcon },
      { label: 'Sales',      to: '/sales',      icon: ShoppingCart },
    ],
  },
  {
    label: 'Quality',
    items: [
      { label: 'Complaints', to: '/complaints', icon: AlertCircle },
    ],
  },
]

export default function Layout() {
  return (
    <div className="flex h-screen bg-gray-50 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-52 flex-shrink-0 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-5 border-b border-gray-100">
          <p className="text-sm font-medium text-gray-900 tracking-tight">WarehouseOS</p>
          <p className="text-xs text-gray-400 mt-0.5">Inventory & Operations</p>
        </div>

        <nav className="flex-1 px-2 py-3 overflow-y-auto">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-2 pt-4 pb-1 text-[10px] font-medium text-gray-400 uppercase tracking-widest">
                {group.label}
              </p>
              {group.items.map(({ label, to, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-colors ${
                      isActive
                        ? 'bg-gray-100 text-gray-900 font-medium'
                        : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
                    }`
                  }
                >
                  <Icon size={14} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-gray-100">
          <p className="text-xs text-gray-400">WarehouseOS v1.0</p>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  )
}