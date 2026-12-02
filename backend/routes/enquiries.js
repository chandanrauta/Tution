const express = require('express');
const router = express.Router();
const { db } = require('../db');

function normalizeBatch(raw = '') {
  return String(raw).trim().replace(/\s+/g, ' ').replace(/^(\d+)\s+(st|nd|rd|th)$/i, '$1$2');
}

function cleanIndianPhone(raw = '') {
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

function isValidIndianPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone);
}

router.get('/', async (req, res) => {
  const result = await db.execute({
    sql: "SELECT * FROM enquiries WHERE institute_id = ? AND status = 'NEW' ORDER BY id DESC",
    args: [req.instituteId],
  });
  res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { name, parent_phone = '', batch = '', expected_fee = 0, notes = '', follow_up_date = '' } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ error: 'Student name is required' });

  const phone = cleanIndianPhone(parent_phone);
  if (!isValidIndianPhone(phone)) {
    return res.status(400).json({ error: 'Valid 10-digit Indian mobile number (starting with 6-9) is required' });
  }

  const cleanBatch = normalizeBatch(batch);
  const result = await db.execute({
    sql: `
      INSERT INTO enquiries (institute_id, name, parent_phone, batch, expected_fee, notes, follow_up_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    args: [req.instituteId, name.trim(), phone, cleanBatch, Number(expected_fee) || 0, notes.trim(), follow_up_date],
  });

  const created = await db.execute({ sql: 'SELECT * FROM enquiries WHERE id = ?', args: [Number(result.lastInsertRowid)] });
  res.status(201).json(created.rows[0]);
});

// 1-tap Convert Enquiry -> Student
router.post('/:id/convert', async (req, res) => {
  const { id } = req.params;
  const enqRes = await db.execute({
    sql: 'SELECT * FROM enquiries WHERE id = ? AND institute_id = ?',
    args: [id, req.instituteId],
  });
  const enq = enqRes.rows[0];
  if (!enq) return res.status(404).json({ error: 'Enquiry not found' });

  const dup = await db.execute({
    sql: 'SELECT id FROM students WHERE institute_id = ? AND LOWER(TRIM(name)) = LOWER(?) AND parent_phone = ?',
    args: [req.instituteId, enq.name, enq.parent_phone],
  });

  if (dup.rows.length === 0) {
    await db.execute({
      sql: 'INSERT INTO students (institute_id, name, parent_phone, batch, monthly_fee) VALUES (?, ?, ?, ?, ?)',
      args: [req.instituteId, enq.name, enq.parent_phone, enq.batch, enq.expected_fee || 0],
    });
  }

  await db.execute({
    sql: "UPDATE enquiries SET status = 'JOINED' WHERE id = ? AND institute_id = ?",
    args: [id, req.instituteId],
  });

  res.json({ converted: true });
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const result = await db.execute({
    sql: 'DELETE FROM enquiries WHERE id = ? AND institute_id = ?',
    args: [id, req.instituteId],
  });
  if (result.rowsAffected === 0) return res.status(404).json({ error: 'Enquiry not found' });
  res.json({ deleted: true });
});

module.exports = router;