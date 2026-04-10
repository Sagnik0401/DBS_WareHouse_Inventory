// src/routes/sales.js
const router = require('express').Router()
const db     = require('../db')

// GET /api/sales — list with joined customer, user, delivery staff, totals
router.get('/', async (req, res, next) => {
  try {
    const { customer_id, delivery_type, from, to } = req.query
    let query = `
      SELECT
        sa.sale_id,
        sa.sale_date,
        sa.delivery_type,
        sa.delivery_location,
        c.name                          AS customer_name,
        u.name                          AS user_name,
        pb.name                         AS packed_by_name,
        db2.name                        AS delivered_by_name,
        COUNT(si.product_id)::int       AS item_count,
        SUM(si.quantity * p.unit_price) AS total_amount
      FROM sale sa
      LEFT JOIN customer c   ON c.customer_id   = sa.customer_id
      JOIN  "user" u         ON u.user_id        = sa.user_id
      LEFT JOIN "user" pb    ON pb.user_id       = sa.packed_by
      LEFT JOIN "user" db2   ON db2.user_id      = sa.delivered_by
      LEFT JOIN sale_item si ON si.sale_id       = sa.sale_id
      LEFT JOIN product   p  ON p.product_id     = si.product_id
      WHERE 1=1
    `
    const params = []

    if (customer_id) {
      params.push(customer_id)
      query += ` AND sa.customer_id = $${params.length}`
    }
    if (delivery_type) {
      params.push(delivery_type)
      query += ` AND sa.delivery_type = $${params.length}`
    }
    if (from) {
      params.push(from)
      query += ` AND sa.sale_date >= $${params.length}`
    }
    if (to) {
      params.push(to)
      query += ` AND sa.sale_date <= $${params.length}`
    }

    query += `
      GROUP BY sa.sale_id, c.name, u.name, pb.name, db2.name
      ORDER BY sa.sale_date DESC
    `

    const { rows } = await db.query(query, params)
    res.json(rows)
  } catch (err) { next(err) }
})

// GET /api/sales/:id — detail with line items
router.get('/:id', async (req, res, next) => {
  try {
    const { rows: [sale] } = await db.query(
      `SELECT sa.*,
              c.name   AS customer_name,
              u.name   AS user_name,
              pb.name  AS packed_by_name,
              db2.name AS delivered_by_name
       FROM sale sa
       LEFT JOIN customer c  ON c.customer_id = sa.customer_id
       JOIN  "user" u        ON u.user_id      = sa.user_id
       LEFT JOIN "user" pb   ON pb.user_id     = sa.packed_by
       LEFT JOIN "user" db2  ON db2.user_id    = sa.delivered_by
       WHERE sa.sale_id = $1`,
      [req.params.id]
    )
    if (!sale) return res.status(404).json({ error: 'Not found' })

    const { rows: items } = await db.query(
      `SELECT si.*, p.name, p.barcode, p.unit_price,
              (si.quantity * p.unit_price) AS line_total
       FROM sale_item si
       JOIN product p ON p.product_id = si.product_id
       WHERE si.sale_id = $1`,
      [req.params.id]
    )

    res.json({ ...sale, items })
  } catch (err) { next(err) }
})

// POST /api/sales
// Body: { customer_id?, user_id, packed_by?, delivered_by?,
//         delivery_type?, delivery_location?, sale_date?,
//         items: [{ product_id, quantity }] }
// Atomically inserts sale + items + decrements inventory (with stock check)
router.post('/', async (req, res, next) => {
  const client = await db.connect()
  try {
    const {
      customer_id, user_id, packed_by, delivered_by,
      delivery_type, delivery_location, sale_date, items,
    } = req.body

    if (!user_id) return res.status(400).json({ error: 'user_id is required' })
    if (!items || items.length === 0) return res.status(400).json({ error: 'At least one item is required' })

    for (const item of items) {
      if (!item.product_id || !item.quantity || item.quantity <= 0) {
        return res.status(400).json({ error: 'Each item needs a valid product_id and quantity > 0' })
      }
    }

    await client.query('BEGIN')

    // 1. Stock validation — check every product before touching anything
    for (const item of items) {
      const { rows: [inv] } = await client.query(
        `SELECT quantity, p.name
         FROM inventory i
         JOIN product p ON p.product_id = i.product_id
         WHERE i.product_id = $1
         FOR UPDATE`,          // row-level lock prevents concurrent overselling
        [item.product_id]
      )

      if (!inv) {
        await client.query('ROLLBACK')
        return res.status(400).json({ error: `Product ${item.product_id} has no inventory record` })
      }
      if (inv.quantity < item.quantity) {
        await client.query('ROLLBACK')
        return res.status(400).json({
          error: `Insufficient stock for "${inv.name}": requested ${item.quantity}, available ${inv.quantity}`,
        })
      }
    }

    // 2. Insert sale header
    const { rows: [sale] } = await client.query(
      `INSERT INTO sale
         (customer_id, user_id, packed_by, delivered_by, delivery_type, delivery_location, sale_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [
        customer_id || null,
        user_id,
        packed_by || null,
        delivered_by || null,
        delivery_type || null,
        delivery_location || null,
        sale_date || new Date().toISOString().slice(0, 10),
      ]
    )

    // 3. Insert line items + decrement inventory
    for (const item of items) {
      await client.query(
        `INSERT INTO sale_item (sale_id, product_id, quantity) VALUES ($1, $2, $3)`,
        [sale.sale_id, item.product_id, item.quantity]
      )

      await client.query(
        `UPDATE inventory SET quantity = quantity - $1 WHERE product_id = $2`,
        [item.quantity, item.product_id]
      )
    }

    await client.query('COMMIT')
    res.status(201).json({ ...sale, items })
  } catch (err) {
    await client.query('ROLLBACK')
    next(err)
  } finally { client.release() }
})

module.exports = router
