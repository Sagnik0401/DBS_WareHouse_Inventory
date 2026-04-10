// src/routes/users.js
const router = require('express').Router()
const db = require('../db')

// GET /api/users - List active users with department info
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT u.user_id, u.name, u.email, u.role, u.is_active, d.department_name
       FROM "user" u
       LEFT JOIN department d ON d.department_id = u.department_id
       WHERE u.is_active = true
       ORDER BY u.name`
    )
    res.json(rows)
  } catch (err) { next(err) }
})

// POST /api/users - Create new user
router.post('/', async (req, res, next) => {
  try {
    const { name, email, password, role, department_id, is_active = true } = req.body
    
    if (!name || !email || !password || !role) {
      return res.status(400).json({ 
        error: 'name, email, password, and role are required' 
      })
    }
    
    // Validate role
    if (!['ADMIN', 'STAFF'].includes(role)) {
      return res.status(400).json({ 
        error: 'role must be either ADMIN or STAFF' 
      })
    }
    
    const { rows: [row] } = await db.query(
      `INSERT INTO "user" (name, email, password, role, department_id, is_active) 
       VALUES ($1, $2, $3, $4, $5) RETURNING 
       user_id, name, email, role, is_active, department_id`,
      [name, email, password, role, department_id || null, is_active]
    )
    res.status(201).json(row)
  } catch (err) { next(err) }
})

// PUT /api/users/:id - Update user
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const { name, email, password, role, department_id, is_active } = req.body
    
    // Build dynamic update query
    const updates = []
    const values = []
    let paramIndex = 1
    
    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`)
      values.push(name)
    }
    if (email !== undefined) {
      updates.push(`email = $${paramIndex++}`)
      values.push(email)
    }
    if (password !== undefined) {
      updates.push(`password = $${paramIndex++}`)
      values.push(password)
    }
    if (role !== undefined) {
      if (!['ADMIN', 'STAFF'].includes(role)) {
        return res.status(400).json({ 
          error: 'role must be either ADMIN or STAFF' 
        })
      }
      updates.push(`role = $${paramIndex++}`)
      values.push(role)
    }
    if (department_id !== undefined) {
      updates.push(`department_id = $${paramIndex++}`)
      values.push(department_id)
    }
    if (is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`)
      values.push(is_active)
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' })
    }
    
    values.push(id) // Add id for WHERE clause
    
    const { rows } = await db.query(
      `UPDATE "user" SET ${updates.join(', ')} WHERE user_id = $${paramIndex} RETURNING 
       user_id, name, email, role, is_active, department_id`,
      values
    )
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }
    
    res.json(rows[0])
  } catch (err) { next(err) }
})

// DELETE /api/users/:id - Deactivate user (soft delete)
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    
    const { rows } = await db.query(
      'UPDATE "user" SET is_active = false WHERE user_id = $1 RETURNING user_id, name',
      [id]
    )
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }
    
    res.json({ message: `User ${rows[0].name} deactivated successfully` })
  } catch (err) { next(err) }
})

module.exports = router
