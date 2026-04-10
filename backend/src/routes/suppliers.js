// src/routes/suppliers.js
const router = require('express').Router()
const db = require('../db')

// GET /api/suppliers - List suppliers with company info
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT s.*, co.company_name
       FROM supplier s
       LEFT JOIN company co ON co.company_id = s.company_id
       ORDER BY s.supplier_name`
    )
    res.json(rows)
  } catch (err) { next(err) }
})

// POST /api/suppliers - Create new supplier
router.post('/', async (req, res, next) => {
  try {
    const { supplier_name, company_id, rating } = req.body
    if (!supplier_name) return res.status(400).json({ error: 'supplier_name is required' })
    
    const { rows: [row] } = await db.query(
      `INSERT INTO supplier (supplier_name, company_id, rating)
       VALUES ($1, $2, $3) RETURNING *`,
      [supplier_name, company_id || null, rating || null]
    )
    res.status(201).json(row)
  } catch (err) { next(err) }
})

// PUT /api/suppliers/:id - Update supplier
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const { supplier_name, company_id, rating } = req.body
    
    if (!supplier_name) {
      return res.status(400).json({ error: 'supplier_name is required' })
    }
    
    const { rows } = await db.query(
      `UPDATE supplier 
       SET supplier_name = $1, company_id = $2, rating = $3 
       WHERE supplier_id = $4 RETURNING *`,
      [supplier_name, company_id || null, rating || null, id]
    )
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Supplier not found' })
    }
    
    res.json(rows[0])
  } catch (err) { next(err) }
})

// DELETE /api/suppliers/:id - Delete supplier
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    
    // Check if supplier has purchases
    const { rows } = await db.query(
      'SELECT COUNT(*) as count FROM purchase WHERE supplier_id = $1',
      [id]
    )
    
    if (parseInt(rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete supplier with associated purchases' 
      })
    }
    
    await db.query('DELETE FROM supplier WHERE supplier_id = $1', [id])
    res.status(204).send()
  } catch (err) { next(err) }
})

module.exports = router
