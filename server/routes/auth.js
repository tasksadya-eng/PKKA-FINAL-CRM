import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { authMiddleware, adminOnly, JWT_SECRET } from '../middleware/auth.js';

const router = Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/setup', async (req, res) => {
  try {
    const { name, username, password } = req.body;
    if (!name || !username || !password) {
      return res.status(400).json({ error: 'Name, username, and password required' });
    }
    const existing = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
    if (existing) {
      return res.status(400).json({ error: 'Super Admin already exists' });
    }
    const hash = await bcrypt.hash(password, 10);
    const result = db.prepare(
      'INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)'
    ).run(username.toLowerCase().trim(), hash, name.trim(), 'admin');
    const user = {
      id: result.lastInsertRowid,
      username: username.toLowerCase().trim(),
      name: name.trim(),
      role: 'admin'
    };
    const token = createToken(user);
    res.json({ user, token });
  } catch (err) {
    if (err.message?.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    const user = db.prepare(
      'SELECT id, username, password_hash, name, role FROM users WHERE username = ?'
    ).get(username.toLowerCase().trim());
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    const { password_hash: _, ...safe } = user;
    const token = createToken(safe);
    res.json({ user: safe, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/check-setup', (req, res) => {
  const admin = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  res.json({ hasAdmin: !!admin });
});

router.get('/me', authMiddleware, (req, res) => {
  const user = db.prepare(
    'SELECT id, username, name, role FROM users WHERE id = ?'
  ).get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

export default router;
