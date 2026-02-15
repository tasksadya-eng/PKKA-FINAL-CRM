import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Activity, Filter, User, FileText, Image } from 'lucide-react';

export default function ActivityLog() {
  const { user } = useAuth();
  const [activities, setActivities] = useState([]);
  const [agents, setAgents] = useState([]);
  const [filter, setFilter] = useState({ agentId: '', leadId: '' });
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [acts, ags] = await Promise.all([
        api.activities.list(filter),
        api.agents.list()
      ]);
      setActivities(acts);
      setAgents(ags);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [filter.agentId, filter.leadId]);

  const getIcon = (type) => {
    switch (type) {
      case 'disposition': return <FileText className="w-4 h-4" />;
      case 'image_attach': return <Image className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const formatType = (type) => {
    return type.replace(/_/g, ' ');
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold text-slate-800 mb-8">Activity Log</h1>
      <div className="mb-6 flex gap-4 items-center">
        <select
          value={filter.agentId}
          onChange={(e) => setFilter({ ...filter, agentId: e.target.value })}
          className="px-4 py-2 rounded-lg border border-slate-200"
        >
          <option value="">All Agents</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Lead ID"
          value={filter.leadId}
          onChange={(e) => setFilter({ ...filter, leadId: e.target.value })}
          className="px-4 py-2 rounded-lg border border-slate-200 w-32"
        />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-500">Loading...</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((a) => (
              <div key={a.id} className="p-4 hover:bg-slate-50/50 flex gap-4">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 flex-shrink-0">
                  {getIcon(a.actionType)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-800">
                    <span className="font-medium">{a.userName}</span>
                    {' · '}
                    <span className="text-slate-500 capitalize">{formatType(a.actionType)}</span>
                    {a.leadName && (
                      <span className="text-slate-600"> on lead: {a.leadName}</span>
                    )}
                  </p>
                  {a.content && (
                    <p className="text-sm text-slate-600 mt-1">{a.content}</p>
                  )}
                  {a.extraData?.filename && (
                    <p className="text-sm text-slate-500 mt-1">Attached: {a.extraData.filename}</p>
                  )}
                  <p className="text-xs text-slate-400 mt-1">
                    {new Date(a.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {activities.length === 0 && (
              <div className="py-16 text-center text-slate-500">No activity yet</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
