// src/routes/customers.js
const router = require('express').Router()
const db     = require('../db')

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await db.query('SELECT * FROM customer ORDER BY name')
    res.json(rows)
  } catch (err) { next(err) }
})

router.post('/', async (req, res, next) => {
  try {
    const { name } = req.body
    if (!name) return res.status(400).json({ error: 'name is required' })
    const { rows: [row] } = await db.query(
      'INSERT INTO customer (name) VALUES ($1) RETURNING *',
      [name]
    )
    res.status(201).json(row)
  } catch (err) { next(err) }
})

module.exports = router
