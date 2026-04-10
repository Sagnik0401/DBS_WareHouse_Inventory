// src/routes/purchases.js
const router = require('express').Router()
const db     = require('../db')

// GET /api/purchases — list with joined supplier, user, item count, complaint flag
router.get('/', async (req, res, next) => {
  try {
    const { supplier_id, from, to } = req.query
    let query = `
      SELECT
        pu.purchase_id,
        pu.purchase_date,
        s.supplier_id,
        s.supplier_name,
        u.name        AS user_name,
        COUNT(pi.product_id)::int            AS item_count,
        SUM(pi.quantity * p.unit_price)      AS total_amount,
        EXISTS (
          SELECT 1 FROM complaint c
          WHERE c.purchase_id = pu.purchase_id
        ) AS has_complaint
      FROM purchase pu
      JOIN supplier s  ON s.supplier_id = pu.supplier_id
      JOIN "user"   u  ON u.user_id     = pu.user_id
      LEFT JOIN purchase_item pi ON pi.purchase_id = pu.purchase_id
      LEFT JOIN product        p  ON p.product_id  = pi.product_id
      WHERE 1=1
    `
    const params = []

    if (supplier_id) {
      params.push(supplier_id)
      query += ` AND pu.supplier_id = $${params.length}`
    }
    if (from) {
      params.push(from)
      query += ` AND pu.purchase_date >= $${params.length}`
    }
    if (to) {
      params.push(to)
      query += ` AND pu.purchase_date <= $${params.length}`
    }

    query += `
      GROUP BY pu.purchase_id, s.supplier_id, s.supplier_name, u.name
      ORDER BY pu.purchase_date DESC
    `

    const { rows } = await db.query(query, params)
    res.json(rows)
  } catch (err) { next(err) }
})

// GET /api/purchases/:id — detail with line items
router.get('/:id', async (req, res, next) => {
  try {
    const { rows: [purchase] } = await db.query(
      `SELECT pu.*, s.supplier_name, u.name AS user_name
       FROM purchase pu
       JOIN supplier s ON s.supplier_id = pu.supplier_id
       JOIN "user"   u ON u.user_id     = pu.user_id
       WHERE pu.purchase_id = $1`,
      [req.params.id]
    )
    if (!purchase) return res.status(404).json({ error: 'Not found' })

    const { rows: items } = await db.query(
      `SELECT pi.*, p.name, p.barcode, p.unit_price,
              (pi.quantity * p.unit_price) AS line_total
       FROM purchase_item pi
       JOIN product p ON p.product_id = pi.product_id
       WHERE pi.purchase_id = $1`,
      [req.params.id]
    )

    res.json({ ...purchase, items })
  } catch (err) { next(err) }
})

// POST /api/purchases
// Body: { supplier_id, user_id, purchase_date?, items: [{ product_id, quantity }] }
// Atomically inserts purchase header + items + increments inventory
router.post('/', async (req, res, next) => {
  const client = await db.connect()
  try {
    const { supplier_id, user_id, purchase_date, items } = req.body

    if (!supplier_id || !user_id)   return res.status(400).json({ error: 'supplier_id and user_id are required' })
    if (!items || items.length === 0) return res.status(400).json({ error: 'At least one item is required' })

    // Validate quantities
    for (const item of items) {
      if (!item.product_id || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({ error: 'Each item needs a valid product_id and quantity > 0' })
      }
    }

    await client.query('BEGIN')

    // 1. Insert purchase header
    const { rows: [purchase] } = await client.query(
      `INSERT INTO purchase (supplier_id, user_id, purchase_date)
       VALUES ($1, $2, $3) RETURNING *`,
      [supplier_id, user_id, purchase_date || new Date().toISOString().slice(0, 10)]
    )

    // 2. Insert line items + increment inventory
    for (const item of items) {
      await client.query(
        `INSERT INTO purchase_item (purchase_id, product_id, quantity) VALUES ($1, $2, $3)`,
        [purchase.purchase_id, item.product_id, item.quantity]
      )

      // Increment inventory (upsert in case row missing)
      await client.query(
        `INSERT INTO inventory (product_id, quantity) VALUES ($1, $2)
         ON CONFLICT (product_id) DO UPDATE
         SET quantity = inventory.quantity + EXCLUDED.quantity`,
        [item.product_id, item.quantity]
      )
    }

    await client.query('COMMIT')
    res.status(201).json({ ...purchase, items })
  } catch (err) {
    await client.query('ROLLBACK')
    next(err)
  } finally { client.release() }
})

module.exports = router
