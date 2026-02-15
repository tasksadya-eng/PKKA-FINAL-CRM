import { Router } from 'express';
import db from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { logActivity } from './activities.js';

const router = Router();

router.use(authMiddleware);

function canAccessLead(req, lead) {
  if (req.user.role === 'admin') return true;
  return lead.assigned_to === req.user.id;
}

router.get('/', (req, res) => {
  let rows;
  if (req.user.role === 'admin') {
    rows = db.prepare(
      `SELECT id, name, email, phone, company, source, status, notes, assigned_to as assignedTo, created_at as createdAt, updated_at as updatedAt
       FROM leads ORDER BY updated_at DESC`
    ).all();
  } else {
    rows = db.prepare(
      `SELECT id, name, email, phone, company, source, status, notes, assigned_to as assignedTo, created_at as createdAt, updated_at as updatedAt
       FROM leads WHERE assigned_to = ? ORDER BY updated_at DESC`
    ).all(req.user.id);
  }
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const lead = db.prepare(
    `SELECT id, name, email, phone, company, source, status, notes, assigned_to as assignedTo, created_at as createdAt, updated_at as updatedAt
     FROM leads WHERE id = ?`
  ).get(id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  if (req.user.role !== 'admin' && lead.assignedTo !== req.user.id) {
    return res.status(403).json({ error: 'Access denied' });
  }
  res.json(lead);
});

router.post('/', (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  const { name, email, phone, company, source, status, notes, assignedTo } = req.body;
  const result = db.prepare(
    `INSERT INTO leads (name, email, phone, company, source, status, notes, assigned_to)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    name || null,
    email || null,
    phone || null,
    company || null,
    source || null,
    status || 'new',
    notes || null,
    assignedTo || null
  );
  const row = db.prepare(
    `SELECT id, name, email, phone, company, source, status, notes, assigned_to as assignedTo, created_at as createdAt, updated_at as updatedAt
     FROM leads WHERE id = ?`
  ).get(result.lastInsertRowid);
  logActivity(result.lastInsertRowid, req.user.id, 'created', `Lead created: ${row.name || 'Untitled'}`);
  res.status(201).json(row);
});

router.post('/bulk', (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  const rows = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'Send an array of {name, phone} objects' });
  }
  const created = [];
  for (const r of rows) {
    const name = (r.name || '').toString().trim() || null;
    const phone = (r.phone || '').toString().trim() || null;
    if (!name && !phone) continue;
    const result = db.prepare(
      `INSERT INTO leads (name, phone, status) VALUES (?, ?, 'new')`
    ).run(name || null, phone || null);
    const id = result.lastInsertRowid;
    logActivity(id, req.user.id, 'created', `Bulk: ${name || 'No name'} - ${phone || 'No phone'}`);
    created.push({ id, name, phone });
  }
  res.status(201).json({ count: created.length, leads: created });
});

router.patch('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  if (!canAccessLead(req, lead)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const allowed = ['name', 'email', 'phone', 'company', 'source', 'status', 'notes', 'assignedTo'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      const dbKey = key === 'assignedTo' ? 'assigned_to' : key;
      updates[dbKey] = req.body[key];
    }
  }
  if (req.user.role !== 'admin' && 'assigned_to' in updates) {
    delete updates.assigned_to;
  }
  updates.updated_at = new Date().toISOString();
  const setClause = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  const values = [...Object.values(updates), id];
  db.prepare(`UPDATE leads SET ${setClause} WHERE id = ?`).run(...values);
  const changes = Object.keys(updates).filter(k => k !== 'updated_at').join(', ');
  logActivity(id, req.user.id, 'updated', `Updated: ${changes}`);
  const row = db.prepare(
    `SELECT id, name, email, phone, company, source, status, notes, assigned_to as assignedTo, created_at as createdAt, updated_at as updatedAt
     FROM leads WHERE id = ?`
  ).get(id);
  res.json(row);
});

router.delete('/:id', (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  const id = parseInt(req.params.id, 10);
  const result = db.prepare('DELETE FROM leads WHERE id = ?').run(id);
  if (result.changes === 0) return res.status(404).json({ error: 'Lead not found' });
  res.status(204).send();
});

export default router;
