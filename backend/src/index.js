// src/index.js
require('dotenv').config()
const express = require('express')
const cors    = require('cors')

const productsRouter    = require('./routes/products')
const inventoryRouter   = require('./routes/inventory')
const purchasesRouter   = require('./routes/purchases')
const salesRouter       = require('./routes/sales')
const complaintsRouter  = require('./routes/complaints')
const suppliersRouter   = require('./routes/suppliers')
const customersRouter   = require('./routes/customers')
const usersRouter       = require('./routes/users')
const categoriesRouter  = require('./routes/categories')
const departmentsRouter = require('./routes/departments')
const companiesRouter   = require('./routes/companies')
const contactsRouter    = require('./routes/contacts')

const app = express()

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }))
app.use(express.json())

// Health check
app.get('/health', (_req, res) => res.json({ status: 'ok' }))

// Routes
app.use('/api/products',    productsRouter)
app.use('/api/inventory',   inventoryRouter)
app.use('/api/purchases',   purchasesRouter)
app.use('/api/sales',       salesRouter)
app.use('/api/complaints',  complaintsRouter)
app.use('/api/suppliers',   suppliersRouter)
app.use('/api/customers',   customersRouter)
app.use('/api/users',       usersRouter)
app.use('/api/categories',  categoriesRouter)
app.use('/api/departments', departmentsRouter)
app.use('/api/companies',   companiesRouter)
app.use('/api/contacts',    contactsRouter)

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: err.message || 'Internal server error' })
})

const PORT = process.env.PORT || 4000
app.listen(PORT, () => console.log(`WarehouseOS API running on :${PORT}`))
