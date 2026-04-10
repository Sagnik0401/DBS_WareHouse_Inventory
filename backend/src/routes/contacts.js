// src/routes/contacts.js
const express = require('express')
const pool = require('../db')

const router = express.Router()

// GET /api/contacts - List all contacts with entity info
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.contact_id, c.phone_number,
             u.user_id, u.name as user_name,
             s.supplier_id, s.supplier_name,
             cu.customer_id, cu.name as customer_name
      FROM contact c
      LEFT JOIN "user" u ON u.user_id = c.user_id
      LEFT JOIN supplier s ON s.supplier_id = c.supplier_id
      LEFT JOIN customer cu ON cu.customer_id = c.customer_id
      ORDER BY c.contact_id
    `)
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// GET /api/contacts/users/:userId - Contacts for specific user
router.get('/users/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params
    const { rows } = await pool.query(
      'SELECT contact_id, phone_number FROM contact WHERE user_id = $1 ORDER BY contact_id',
      [userId]
    )
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// GET /api/contacts/suppliers/:supplierId - Contacts for specific supplier
router.get('/suppliers/:supplierId', async (req, res, next) => {
  try {
    const { supplierId } = req.params
    const { rows } = await pool.query(
      'SELECT contact_id, phone_number FROM contact WHERE supplier_id = $1 ORDER BY contact_id',
      [supplierId]
    )
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// GET /api/contacts/customers/:customerId - Contacts for specific customer
router.get('/customers/:customerId', async (req, res, next) => {
  try {
    const { customerId } = req.params
    const { rows } = await pool.query(
      'SELECT contact_id, phone_number FROM contact WHERE customer_id = $1 ORDER BY contact_id',
      [customerId]
    )
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// POST /api/contacts - Add new contact
router.post('/', async (req, res, next) => {
  try {
    const { phone_number, user_id, supplier_id, customer_id } = req.body
    
    if (!phone_number) {
      return res.status(400).json({ error: 'phone_number is required' })
    }
    
    // Validate polymorphic relationship - exactly one entity must be provided
    const entityCount = [user_id, supplier_id, customer_id].filter(Boolean).length
    if (entityCount !== 1) {
      return res.status(400).json({ 
        error: 'Contact must belong to exactly one entity (user, supplier, or customer)' 
      })
    }
    
    const { rows: [row] } = await pool.query(
      `INSERT INTO contact (phone_number, user_id, supplier_id, customer_id) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [phone_number, user_id || null, supplier_id || null, customer_id || null]
    )
    res.status(201).json(row)
  } catch (err) {
    next(err)
  }
})

// PUT /api/contacts/:id - Update contact
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const { phone_number, user_id, supplier_id, customer_id } = req.body
    
    if (!phone_number) {
      return res.status(400).json({ error: 'phone_number is required' })
    }
    
    // Validate polymorphic relationship
    const entityCount = [user_id, supplier_id, customer_id].filter(Boolean).length
    if (entityCount !== 1) {
      return res.status(400).json({ 
        error: 'Contact must belong to exactly one entity (user, supplier, or customer)' 
      })
    }
    
    const { rows } = await pool.query(
      `UPDATE contact 
       SET phone_number = $1, user_id = $2, supplier_id = $3, customer_id = $4 
       WHERE contact_id = $5 RETURNING *`,
      [phone_number, user_id || null, supplier_id || null, customer_id || null, id]
    )
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' })
    }
    
    res.json(rows[0])
  } catch (err) {
    next(err)
  }
})

// DELETE /api/contacts/:id - Delete contact
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    
    const { rowCount } = await pool.query(
      'DELETE FROM contact WHERE contact_id = $1',
      [id]
    )
    
    if (rowCount === 0) {
      return res.status(404).json({ error: 'Contact not found' })
    }
    
    res.status(204).send()
  } catch (err) {
    next(err)
  }
})

module.exports = router
