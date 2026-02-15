import { Router } from 'express';
import db from '../db.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

function canAccessLead(req, leadId) {
  if (req.user.role === 'admin') return true;
  const lead = db.prepare('SELECT assigned_to FROM leads WHERE id = ?').get(leadId);
  return lead && lead.assigned_to === req.user.id;
}

function logActivity(leadId, userId, actionType, content, extraData = null) {
  db.prepare(
    'INSERT INTO lead_activities (lead_id, user_id, action_type, content, extra_data) VALUES (?, ?, ?, ?, ?)'
  ).run(leadId, userId, actionType, content || null, extraData ? JSON.stringify(extraData) : null);
}

router.get('/', (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  const { agentId, leadId } = req.query;
  let sql = `
    SELECT a.id, a.lead_id as leadId, a.user_id as userId, a.action_type as actionType,
           a.content, a.extra_data as extraData, a.created_at as createdAt,
           u.name as userName, l.name as leadName
    FROM lead_activities a
    JOIN users u ON a.user_id = u.id
    JOIN leads l ON a.lead_id = l.id
    WHERE 1=1
  `;
  const params = [];
  if (agentId) { sql += ' AND a.user_id = ?'; params.push(agentId); }
  if (leadId) { sql += ' AND a.lead_id = ?'; params.push(leadId); }
  sql += ' ORDER BY a.created_at DESC LIMIT 500';
  const rows = db.prepare(sql).all(...params);
  const parsed = rows.map(r => ({
    ...r,
    extraData: r.extraData ? JSON.parse(r.extraData) : null
  }));
  res.json(parsed);
});

router.get('/lead/:leadId', (req, res) => {
  const leadId = parseInt(req.params.leadId, 10);
  if (!canAccessLead(req, leadId)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  const rows = db.prepare(`
    SELECT a.id, a.action_type as actionType, a.content, a.extra_data as extraData, a.created_at as createdAt,
           u.name as userName
    FROM lead_activities a
    JOIN users u ON a.user_id = u.id
    WHERE a.lead_id = ?
    ORDER BY a.created_at DESC
  `).all(leadId);
  const parsed = rows.map(r => ({
    ...r,
    extraData: r.extraData ? JSON.parse(r.extraData) : null
  }));
  res.json(parsed);
});

router.post('/disposition', (req, res) => {
  const { leadId, disposition } = req.body;
  if (!leadId || !disposition || !disposition.trim()) {
    return res.status(400).json({ error: 'Lead ID and disposition text required' });
  }
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(parseInt(leadId, 10));
  if (!lead) return res.status(404).json({ error: 'Lead not found' });
  if (!canAccessLead(req, lead)) return res.status(403).json({ error: 'Access denied' });
  logActivity(lead.id, req.user.id, 'disposition', disposition.trim());
  db.prepare('UPDATE leads SET updated_at = datetime(\'now\') WHERE id = ?').run(lead.id);
  const row = db.prepare('SELECT * FROM lead_activities WHERE id = (SELECT last_insert_rowid())').get();
  res.status(201).json({
    id: db.exec('SELECT last_insert_rowid() as id')[0]?.values[0]?.[0],
    leadId: lead.id,
    actionType: 'disposition',
    content: disposition.trim(),
    createdAt: new Date().toISOString()
  });
});

export { logActivity };
export default router;
