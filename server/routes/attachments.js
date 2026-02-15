import { Router } from 'express';
import db from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { logActivity } from './activities.js';

const router = Router();

router.use(authMiddleware);

const MAX_SIZE = 500 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

function canAccessLead(req, leadId) {
  if (req.user.role === 'admin') return true;
  const lead = db.prepare('SELECT assigned_to FROM leads WHERE id = ?').get(leadId);
  return lead && lead.assigned_to === req.user.id;
}

router.get('/lead/:leadId', (req, res) => {
  const leadId = parseInt(req.params.leadId, 10);
  if (!canAccessLead(req, leadId)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const rows = db.prepare(`
    SELECT id, filename, created_at as createdAt
    FROM lead_attachments WHERE lead_id = ?
    ORDER BY created_at DESC
  `).all(leadId);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const row = db.prepare('SELECT * FROM lead_attachments WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ error: 'Attachment not found' });
  if (!canAccessLead(req, row.lead_id)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  res.json({
    id: row.id,
    filename: row.filename,
    dataBase64: row.data_base64,
    createdAt: row.created_at
  });
});

router.post('/', (req, res) => {
  const { leadId, filename, dataBase64 } = req.body;
  if (!leadId || !filename || !dataBase64) {
    return res.status(400).json({ error: 'Lead ID, filename, and image data required' });
  }
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(parseInt(leadId, 10));
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  if (!canAccessLead(req, lead)) return res.status(403).json({ error: 'Access denied' });
  const size = Math.ceil((dataBase64.length * 3) / 4);
  if (size > MAX_SIZE) {
    return res.status(400).json({ error: 'Image too large (max 500KB)' });
  }
  const result = db.prepare(
    'INSERT INTO lead_attachments (lead_id, user_id, filename, data_base64) VALUES (?, ?, ?, ?)'
  ).run(lead.id, req.user.id, filename, dataBase64);
  const id = db.exec('SELECT last_insert_rowid() as id')[0]?.values[0]?.[0];
  logActivity(lead.id, req.user.id, 'image_attach', null, { filename, attachmentId: id });
  db.prepare('UPDATE leads SET updated_at = datetime(\'now\') WHERE id = ?').run(lead.id);
  res.status(201).json({
    id,
    filename,
    createdAt: new Date().toISOString()
  });
});

export default router;
