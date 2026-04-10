// src/routes/categories.js
const express = require('express')
const pool = require('../db')

const router = express.Router()

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT category_id, category_name FROM category ORDER BY category_name'
    )
    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch categories' })
  }
})

module.exports = router
