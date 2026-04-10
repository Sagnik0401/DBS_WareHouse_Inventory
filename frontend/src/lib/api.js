// FILE: frontend/src/lib/api.js

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api'

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export const api = {

  products: {
    list:         (params = {}) => request(`/products?${new URLSearchParams(params)}`),
    get:          (id)          => request(`/products/${id}`),
    getByBarcode: (barcode)     => request(`/products/barcode/${encodeURIComponent(barcode)}`),
    create:       (body)        => request('/products', { method: 'POST', body: JSON.stringify(body) }),
    update:       (id, body)    => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  },

  inventory: {
    list: ()   => request('/inventory'),
    get:  (id) => request(`/inventory/${id}`),
  },

  purchases: {
    list:   (params = {}) => request(`/purchases?${new URLSearchParams(params)}`),
    get:    (id)          => request(`/purchases/${id}`),
    create: (body)        => request('/purchases', { method: 'POST', body: JSON.stringify(body) }),
  },

  sales: {
    list:   (params = {}) => request(`/sales?${new URLSearchParams(params)}`),
    get:    (id)          => request(`/sales/${id}`),
    create: (body)        => request('/sales', { method: 'POST', body: JSON.stringify(body) }),
  },

  complaints: {
    list:         ()           => request('/complaints'),
    create:       (body)       => request('/complaints', { method: 'POST', body: JSON.stringify(body) }),
    updateStatus: (id, status) => request(`/complaints/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  },

  suppliers: {
    list:   ()     => request('/suppliers'),
    create: (body) => request('/suppliers', { method: 'POST', body: JSON.stringify(body) }),
  },

  customers: {
    list:   ()     => request('/customers'),
    create: (body) => request('/customers', { method: 'POST', body: JSON.stringify(body) }),
  },

  users: {
    list: (params = {}) => request(`/users?${new URLSearchParams(params)}`),
  },

  categories: {
    list: () => request('/categories'),
  },

  departments: {
    list: () => request('/departments'),
  },
}