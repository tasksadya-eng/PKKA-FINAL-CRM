import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { Settings as SettingsIcon, Lock, User, UserPlus } from 'lucide-react';

export default function Settings() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('password');
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [usernameForm, setUsernameForm] = useState({ new: '' });
  const [adminForm, setAdminForm] = useState({ name: '', username: '', password: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (passwordForm.new !== passwordForm.confirm) {
      setError('New passwords do not match');
      return;
    }
    if (passwordForm.new.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }
    setLoading(true);
    try {
      await api.settings.changePassword(passwordForm.current, passwordForm.new);
      setSuccess('Password changed successfully');
      setPasswordForm({ current: '', new: '', confirm: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChangeUsername = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!usernameForm.new.trim()) {
      setError('Enter new username');
      return;
    }
    setLoading(true);
    try {
      const { user: u, token } = await api.settings.changeUsername(usernameForm.new);
      localStorage.setItem('greva_crm_token', token);
      localStorage.setItem('greva_crm_user', JSON.stringify(u));
      window.location.reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (adminForm.password.length < 4) {
      setError('Password must be at least 4 characters');
      return;
    }
    setLoading(true);
    try {
      await api.settings.addAdmin(adminForm.name, adminForm.username, adminForm.password);
      setSuccess('Admin added successfully');
      setAdminForm({ name: '', username: '', password: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-xl">
      <h1 className="text-2xl font-semibold text-slate-800 mb-8">Settings</h1>
      <div className="flex gap-2 mb-6">
        {['password', 'username', 'admin'].map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setError(''); setSuccess(''); }}
            className={`px-4 py-2 rounded-lg font-medium capitalize ${
              tab === t ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t === 'password' ? 'Change Password' : t === 'username' ? 'Change ID' : 'Add Admin'}
          </button>
        ))}
      </div>
      {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">{error}</div>}
      {success && <div className="mb-4 p-3 rounded-lg bg-emerald-50 text-emerald-700 text-sm">{success}</div>}

      {tab === 'password' && (
        <form onSubmit={handleChangePassword} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              value={passwordForm.current}
              onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
              required
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
            <input
              type="password"
              value={passwordForm.new}
              onChange={(e) => setPasswordForm({ ...passwordForm, new: e.target.value })}
              required
              minLength={4}
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Confirm New Password</label>
            <input
              type="password"
              value={passwordForm.confirm}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
              required
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium disabled:opacity-60">
            Change Password
          </button>
        </form>
      )}

      {tab === 'username' && (
        <form onSubmit={handleChangeUsername} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
          <p className="text-sm text-slate-600">Current ID: <strong>{user?.username}</strong></p>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">New Admin ID (Username)</label>
            <input
              type="text"
              value={usernameForm.new}
              onChange={(e) => setUsernameForm({ new: e.target.value })}
              placeholder="new_admin_id"
              required
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium disabled:opacity-60">
            Change ID
          </button>
        </form>
      )}

      {tab === 'admin' && (
        <form onSubmit={handleAddAdmin} className="space-y-4 bg-white rounded-xl border border-slate-200 p-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
            <input
              type="text"
              value={adminForm.name}
              onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
              placeholder="Admin name"
              required
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Login ID</label>
            <input
              type="text"
              value={adminForm.username}
              onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value })}
              placeholder="admin_id"
              required
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={adminForm.password}
              onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
              placeholder="••••••••"
              required
              minLength={4}
              className="w-full px-4 py-2 rounded-lg border border-slate-200"
            />
          </div>
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium disabled:opacity-60">
            Add Admin
          </button>
        </form>
      )}
    </div>
  );
}
