// src/routes/complaints.js
const router = require('express').Router()
const db     = require('../db')

// GET /api/complaints
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query
    let query = `
      SELECT
        co.complaint_id,
        co.complaint_date,
        co.purchase_id,
        co.damaged_quantity,
        co.description,
        co.status,
        s.supplier_name,
        p.name  AS product_name,
        u.name  AS reported_by_name
      FROM complaint co
      LEFT JOIN supplier s ON s.supplier_id = co.supplier_id
      LEFT JOIN product  p ON p.product_id  = co.product_id
      LEFT JOIN "user"   u ON u.user_id     = co.reported_by
      WHERE 1=1
    `
    const params = []
    if (status) {
      params.push(status)
      query += ` AND co.status = $${params.length}`
    }
    query += ' ORDER BY co.complaint_date DESC'

    const { rows } = await db.query(query, params)
    res.json(rows)
  } catch (err) { next(err) }
})

// POST /api/complaints
router.post('/', async (req, res, next) => {
  try {
    const {
      purchase_id, supplier_id, product_id,
      reported_by, damaged_quantity, description,
    } = req.body

    // At minimum we need a supplier or a purchase
    if (!supplier_id && !purchase_id) {
      return res.status(400).json({ error: 'supplier_id or purchase_id is required' })
    }

    const { rows: [complaint] } = await db.query(
      `INSERT INTO complaint
         (purchase_id, supplier_id, product_id, reported_by, damaged_quantity, description)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [purchase_id || null, supplier_id || null, product_id || null,
       reported_by || null, damaged_quantity || null, description || null]
    )

    res.status(201).json(complaint)
  } catch (err) { next(err) }
})

// PATCH /api/complaints/:id/status
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body
    const allowed = ['open', 'resolved', 'pending']
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${allowed.join(', ')}` })
    }

    const { rows: [complaint] } = await db.query(
      `UPDATE complaint SET status = $1 WHERE complaint_id = $2 RETURNING *`,
      [status, req.params.id]
    )
    if (!complaint) return res.status(404).json({ error: 'Not found' })

    // If resolving, optionally recompute supplier rating
    if (status === 'resolved' && complaint.supplier_id) {
      await db.query(
        `UPDATE supplier
         SET rating = (
           SELECT ROUND(
             1.0 - (
               COALESCE(SUM(c2.damaged_quantity), 0)::numeric /
               NULLIF(SUM(pi2.quantity), 0)::numeric
             ), 2
           )
           FROM complaint c2
           JOIN purchase_item pi2 ON pi2.purchase_id = c2.purchase_id
                                  AND pi2.product_id  = c2.product_id
           WHERE c2.supplier_id = $1
             AND c2.status = 'resolved'
         )
         WHERE supplier_id = $1`,
        [complaint.supplier_id]
      )
    }

    res.json(complaint)
  } catch (err) { next(err) }
})

module.exports = router
