// src/routes/companies.js
const express = require('express')
const pool = require('../db')

const router = express.Router()

// GET /api/companies - List all companies
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT company_id, company_name FROM company ORDER BY company_name'
    )
    res.json(rows)
  } catch (err) {
    next(err)
  }
})

// POST /api/companies - Create new company
router.post('/', async (req, res, next) => {
  try {
    const { company_name } = req.body
    if (!company_name) {
      return res.status(400).json({ error: 'company_name is required' })
    }
    
    const { rows: [row] } = await pool.query(
      'INSERT INTO company (company_name) VALUES ($1) RETURNING *',
      [company_name]
    )
    res.status(201).json(row)
  } catch (err) {
    next(err)
  }
})

// PUT /api/companies/:id - Update company
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const { company_name } = req.body
    
    if (!company_name) {
      return res.status(400).json({ error: 'company_name is required' })
    }
    
    const { rows } = await pool.query(
      'UPDATE company SET company_name = $1 WHERE company_id = $2 RETURNING *',
      [company_name, id]
    )
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' })
    }
    
    res.json(rows[0])
  } catch (err) {
    next(err)
  }
})

// DELETE /api/companies/:id - Delete company (soft delete via supplier check)
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    
    // Check if company has suppliers
    const { rows } = await pool.query(
      'SELECT COUNT(*) as count FROM supplier WHERE company_id = $1',
      [id]
    )
    
    if (parseInt(rows[0].count) > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete company with associated suppliers' 
      })
    }
    
    await pool.query('DELETE FROM company WHERE company_id = $1', [id])
    res.status(204).send()
  } catch (err) {
    next(err)
  }
})

module.exports = router
