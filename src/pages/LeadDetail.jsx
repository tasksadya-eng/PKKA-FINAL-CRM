import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { ArrowLeft, Send, Paperclip, FileText } from 'lucide-react';

const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

export default function LeadDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lead, setLead] = useState(null);
  const [activities, setActivities] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [disposition, setDisposition] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [leadRes, actsRes, attsRes] = await Promise.all([
        api.leads.get(id),
        api.activities.forLead(id),
        api.attachments.list(id)
      ]);
      setLead(leadRes);
      setActivities(actsRes);
      setAttachments(attsRes);
    } catch (err) {
      console.error(err);
      setLead(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleAddDisposition = async (e) => {
    e.preventDefault();
    if (!disposition.trim()) return;
    setSubmitting(true);
    try {
      await api.activities.addDisposition(id, disposition);
      setDisposition('');
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select an image (JPEG, PNG, GIF, WebP)');
      return;
    }
    if (file.size > 500 * 1024) {
      alert('Image must be under 500KB');
      return;
    }
    setSubmitting(true);
    try {
      const base64 = await new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result.split(',')[1]);
        reader.onerror = rej;
        reader.readAsDataURL(file);
      });
      await api.attachments.add(id, file.name, base64);
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      await api.leads.update(id, { status: newStatus });
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!lead) return <div className="p-8">Lead not found.</div>;

  return (
    <div className="p-8 max-w-3xl">
      <button
        onClick={() => navigate('/leads')}
        className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Leads
      </button>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
        <div className="p-6 border-b border-slate-100">
          <h1 className="text-xl font-semibold text-slate-800">{lead.name || 'Untitled'}</h1>
          <p className="text-slate-600 mt-1">{lead.phone || '-'}</p>
          <p className="text-slate-600">{lead.email || '-'}</p>
          <div className="mt-4 flex items-center gap-2">
            <select
              value={lead.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="text-sm rounded-lg border border-slate-200 px-3 py-1.5"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-medium text-slate-800 mb-4">Add Disposition</h2>
          <form onSubmit={handleAddDisposition} className="flex gap-2">
            <input
              type="text"
              value={disposition}
              onChange={(e) => setDisposition(e.target.value)}
              placeholder="e.g. Called, no answer. Will try again tomorrow."
              className="flex-1 px-4 py-2 rounded-lg border border-slate-200"
            />
            <button
              type="submit"
              disabled={submitting || !disposition.trim()}
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-medium disabled:opacity-60 flex items-center gap-2"
            >
              <Send className="w-4 h-4" /> Add
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-medium text-slate-800 mb-4">Attach Image</h2>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={submitting}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-60"
          >
            <Paperclip className="w-4 h-4" /> Choose image (max 500KB)
          </button>
          {attachments.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {attachments.map((a) => (
                <a
                  key={a.id}
                  href={`#`}
                  onClick={async (e) => {
                    e.preventDefault();
                    const data = await api.attachments.get(a.id);
                    window.open(`data:image;base64,${data.dataBase64}`, '_blank');
                  }}
                  className="text-sm text-emerald-600 hover:underline"
                >
                  {a.filename}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-medium text-slate-800 mb-4">Activity</h2>
          <div className="space-y-3">
            {activities.map((a) => (
              <div key={a.id} className="flex gap-3 p-3 rounded-lg bg-slate-50">
                <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center flex-shrink-0">
                  {a.actionType === 'image_attach' ? (
                    <Paperclip className="w-4 h-4 text-slate-600" />
                  ) : (
                    <FileText className="w-4 h-4 text-slate-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700">{a.userName}</p>
                  {a.content && <p className="text-sm text-slate-600">{a.content}</p>}
                  {a.extraData?.filename && (
                    <p className="text-xs text-slate-500">Attached: {a.extraData.filename}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(a.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {activities.length === 0 && (
              <p className="text-slate-500 text-sm">No activity yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
