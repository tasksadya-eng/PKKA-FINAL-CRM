import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authMiddleware, adminOnly } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware, adminOnly);

router.get('/', (req, res) => {
  const agents = db.prepare(
    'SELECT id, username, name, role, created_at FROM users WHERE role = ? ORDER BY name'
  ).all('agent');
  res.json(agents);
});

router.post('/', async (req, res) => {
  try {
    const { name, username, password } = req.body;
    if (!name || !username || !password) {
      return res.status(400).json({ error: 'Name, username, and password required' });
    }
    if (password.length < 4) {
      return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }
    const exists = db.prepare('SELECT id FROM users WHERE username = ?').get(username.toLowerCase().trim());
    if (exists) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = db.prepare(
      'INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)'
    ).run(username.toLowerCase().trim(), hash, name.trim(), 'agent');
    res.status(201).json({
      id: result.lastInsertRowid,
      username: username.toLowerCase().trim(),
      name: name.trim(),
      role: 'agent'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
