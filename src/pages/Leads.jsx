import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Upload, Eye } from 'lucide-react';

const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

export default function Leads() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const [leads, setLeads] = useState([]);
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    source: '',
    status: 'new',
    notes: '',
    assignedTo: null
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [leadsRes, agentsRes] = await Promise.all([
        api.leads.list(),
        isAdmin ? api.agents.list() : Promise.resolve([])
      ]);
      setLeads(leadsRes);
      setAgents(agentsRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchData();
  }, [user, isAdmin]);

  const resetForm = () => {
    setForm({
      name: '',
      email: '',
      phone: '',
      company: '',
      source: '',
      status: 'new',
      notes: '',
      assignedTo: null
    });
    setEditing(null);
  };

  const openCreate = () => {
    resetForm();
    setModal('create');
  };

  const openEdit = (lead) => {
    setForm({
      name: lead.name || '',
      email: lead.email || '',
      phone: lead.phone || '',
      company: lead.company || '',
      source: lead.source || '',
      status: lead.status || 'new',
      notes: lead.notes || '',
      assignedTo: lead.assignedTo ?? null
    });
    setEditing(lead);
    setModal('edit');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.leads.create({
        ...form,
        assignedTo: form.assignedTo || null
      });
      setModal(null);
      resetForm();
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api.leads.update(editing.id, form);
      setModal(null);
      resetForm();
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this lead?')) return;
    try {
      await api.leads.delete(id);
      setModal(null);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAssign = async (leadId, agentId) => {
    try {
      await api.leads.update(leadId, { assignedTo: agentId || null });
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-slate-800">Leads</h1>
        {isAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => setBulkModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium transition"
            >
              <Upload className="w-5 h-5" />
              Bulk Upload
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700 transition"
            >
              <Plus className="w-5 h-5" />
              Add Lead
            </button>
          </div>
        )}
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500">Loading...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50">
                    <th className="text-left py-4 px-6 text-sm font-medium text-slate-600">Name</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-slate-600">Contact</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-slate-600">Company</th>
                    <th className="text-left py-4 px-6 text-sm font-medium text-slate-600">Status</th>
                    {isAdmin && <th className="text-left py-4 px-6 text-sm font-medium text-slate-600">Assigned To</th>}
                    <th className="text-right py-4 px-6 text-sm font-medium text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                  <td className="py-4 px-6">
                    <button
                      onClick={() => navigate(`/leads/${lead.id}`)}
                      className="font-medium text-slate-800 hover:text-emerald-600 text-left flex items-center gap-2"
                    >
                      {lead.name || '-'} <Eye className="w-4 h-4 opacity-50" />
                    </button>
                  </td>
                      <td className="py-4 px-6">
                        <div className="text-sm text-slate-600">{lead.email || '-'}</div>
                        {lead.phone && <div className="text-xs text-slate-500">{lead.phone}</div>}
                      </td>
                      <td className="py-4 px-6 text-slate-600">{lead.company || '-'}</td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                          lead.status === 'won' ? 'bg-emerald-100 text-emerald-700' :
                          lead.status === 'lost' ? 'bg-red-100 text-red-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {lead.status}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="py-4 px-6">
                          <select
                            value={lead.assignedTo ?? ''}
                            onChange={(e) => handleAssign(lead.id, e.target.value ? Number(e.target.value) : null)}
                            className="text-sm rounded-lg border border-slate-200 px-3 py-1.5 focus:border-emerald-500 outline-none"
                          >
                            <option value="">Unassigned</option>
                            {agents.map((a) => (
                              <option key={a.id} value={a.id}>{a.name}</option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openEdit(lead)}
                            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                            title="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => handleDelete(lead.id)}
                              className="p-2 rounded-lg hover:bg-red-50 text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {leads.length === 0 && (
              <div className="py-16 text-center text-slate-500">
                {isAdmin ? 'No leads yet. Add your first lead!' : 'No leads assigned to you yet.'}
              </div>
            )}
          </>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800">
                {modal === 'create' ? 'Add Lead' : 'Edit Lead'}
              </h2>
            </div>
            <form onSubmit={modal === 'create' ? handleCreate : handleUpdate} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Company</label>
                <input
                  type="text"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Source</label>
                <input
                  type="text"
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  placeholder="e.g. Website, Referral"
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              {isAdmin && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Assign To</label>
                  <select
                    value={form.assignedTo ?? ''}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value ? Number(e.target.value) : null })}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setModal(null); resetForm(); }}
                  className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700"
                >
                  {modal === 'create' ? 'Create' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bulkModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setBulkModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-200">
              <h2 className="text-xl font-semibold text-slate-800">Bulk Upload</h2>
              <p className="text-sm text-slate-500 mt-1">Paste name and phone (one per line). Format: Name, Phone or Name	Phone</p>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const lines = bulkText.trim().split(/\n/).filter(Boolean);
                const rows = lines.map((line) => {
                  const parts = line.split(/[\t,]/).map(p => p.trim());
                  return { name: parts[0] || '', phone: parts[1] || '' };
                }).filter(r => r.name || r.phone);
                if (rows.length === 0) {
                  alert('No valid rows. Use format: Name, Phone');
                  return;
                }
                try {
                  const res = await api.leads.bulk(rows);
                  alert(`Uploaded ${res.count} leads`);
                  setBulkModal(false);
                  setBulkText('');
                  fetchData();
                } catch (err) {
                  alert(err.message);
                }
              }}
              className="p-6 space-y-4"
            >
              <textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="John Doe, 9876543210&#10;Jane Smith, 9123456789"
                rows={8}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 font-mono text-sm resize-none"
              />
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setBulkModal(false); setBulkText(''); }}
                  className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-700"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-medium">
                  Upload
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
