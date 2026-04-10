// src/routes/products.js
const router = require('express').Router()
const db     = require('../db')

// GET /api/products
router.get('/', async (req, res, next) => {
  try {
    const { category_id, search } = req.query
    let query = `
      SELECT p.*, c.category_name
      FROM product p
      LEFT JOIN category c ON p.category_id = c.category_id
      WHERE 1=1
    `
    const params = []
    if (category_id) {
      params.push(category_id)
      query += ` AND p.category_id = $${params.length}`
    }
    if (search) {
      params.push(`%${search}%`)
      query += ` AND (p.name ILIKE $${params.length} OR p.barcode ILIKE $${params.length})`
    }
    query += ' ORDER BY p.name'

    const { rows } = await db.query(query, params)
    res.json(rows)
  } catch (err) { next(err) }
})

// GET /api/products/barcode/:barcode  — used by barcode scanner
router.get('/barcode/:barcode', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, c.category_name, i.quantity
       FROM product p
       LEFT JOIN category c ON p.category_id = c.category_id
       LEFT JOIN inventory i ON i.product_id = p.product_id
       WHERE p.barcode = $1`,
      [req.params.barcode]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Product not found' })
    res.json(rows[0])
  } catch (err) { next(err) }
})

// GET /api/products/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      `SELECT p.*, c.category_name, i.quantity
       FROM product p
       LEFT JOIN category c ON p.category_id = c.category_id
       LEFT JOIN inventory i ON i.product_id = p.product_id
       WHERE p.product_id = $1`,
      [req.params.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    res.json(rows[0])
  } catch (err) { next(err) }
})

// POST /api/products — create product + initialise inventory row
router.post('/', async (req, res, next) => {
  const client = await db.connect()
  try {
    const { name, barcode, category_id, units_per_package, unit_price, initial_quantity = 0 } = req.body
    if (!name || !unit_price) return res.status(400).json({ error: 'name and unit_price are required' })

    await client.query('BEGIN')

    const { rows: [product] } = await client.query(
      `INSERT INTO product (name, barcode, category_id, units_per_package, unit_price)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [name, barcode || null, category_id || null, units_per_package || null, unit_price]
    )

    await client.query(
      `INSERT INTO inventory (product_id, quantity) VALUES ($1, $2)`,
      [product.product_id, initial_quantity]
    )

    await client.query('COMMIT')
    res.status(201).json(product)
  } catch (err) {
    await client.query('ROLLBACK')
    next(err)
  } finally { client.release() }
})

// PUT /api/products/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, barcode, category_id, units_per_package, unit_price } = req.body
    const { rows } = await db.query(
      `UPDATE product SET
         name = COALESCE($1, name),
         barcode = COALESCE($2, barcode),
         category_id = COALESCE($3, category_id),
         units_per_package = COALESCE($4, units_per_package),
         unit_price = COALESCE($5, unit_price)
       WHERE product_id = $6 RETURNING *`,
      [name, barcode, category_id, units_per_package, unit_price, req.params.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    res.json(rows[0])
  } catch (err) { next(err) }
})

module.exports = router
