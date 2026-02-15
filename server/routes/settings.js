import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db.js';
import { authMiddleware, adminOnly, JWT_SECRET } from '../middleware/auth.js';
import jwt from 'jsonwebtoken';

const router = Router();

router.use(authMiddleware, adminOnly);

function createToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password required' });
    }
    if (newPassword.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters' });
    }
    const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
    if (!user || !(await bcrypt.compare(currentPassword, user.password_hash))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/change-username', async (req, res) => {
  try {
    const { newUsername } = req.body;
    if (!newUsername || !newUsername.trim()) {
      return res.status(400).json({ error: 'New username required' });
    }
    const u = newUsername.toLowerCase().trim();
    const exists = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(u, req.user.id);
    if (exists) {
      return res.status(400).json({ error: 'Username already taken' });
    }
    db.prepare('UPDATE users SET username = ? WHERE id = ?').run(u, req.user.id);
    const user = db.prepare('SELECT id, username, name, role FROM users WHERE id = ?').get(req.user.id);
    const token = createToken(user);
    res.json({ user, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/add-admin', async (req, res) => {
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
    ).run(username.toLowerCase().trim(), hash, name.trim(), 'admin');
    const user = db.prepare('SELECT id, username, name, role FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
