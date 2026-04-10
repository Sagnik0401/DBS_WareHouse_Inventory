// src/routes/inventory.js
const router = require('express').Router()
const db     = require('../db')

// GET /api/inventory — all products with current stock + last transaction dates
router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await db.query(`
      SELECT
        i.product_id,
        p.name          AS product_name,
        p.barcode,
        i.quantity,
        (
          SELECT MAX(pur.purchase_date)
          FROM purchase_item pi2
          JOIN purchase pur ON pur.purchase_id = pi2.purchase_id
          WHERE pi2.product_id = i.product_id
        ) AS last_purchase_date,
        (
          SELECT MAX(s.sale_date)
          FROM sale_item si2
          JOIN sale s ON s.sale_id = si2.sale_id
          WHERE si2.product_id = i.product_id
        ) AS last_sale_date
      FROM inventory i
      JOIN product p ON p.product_id = i.product_id
      ORDER BY i.quantity ASC, p.name
    `)
    res.json(rows)
  } catch (err) { next(err) }
})

// GET /api/inventory/:productId
router.get('/:productId', async (req, res, next) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM inventory WHERE product_id = $1',
      [req.params.productId]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Not found' })
    res.json(rows[0])
  } catch (err) { next(err) }
})

module.exports = router
