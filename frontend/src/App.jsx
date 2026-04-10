// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Products from './pages/Products'
import Inventory from './pages/Inventory'
import Purchases from './pages/Purchases'
import Sales from './pages/Sales'
import Complaints from './pages/Complaints'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="products"   element={<Products />} />
          <Route path="inventory"  element={<Inventory />} />
          <Route path="purchases"  element={<Purchases currentUserId={1} />} />
          <Route path="sales"      element={<Sales currentUserId={1} />} />
          <Route path="complaints" element={<Complaints />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

// src/index.js  (entry)
// import React from 'react'
// import ReactDOM from 'react-dom/client'
// import App from './App'
// ReactDOM.createRoot(document.getElementById('root')).render(<App />)
