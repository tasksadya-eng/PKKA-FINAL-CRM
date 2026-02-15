import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { User } from 'lucide-react';

export default function Agents() {
  const [agents, setAgents] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [agentsRes, leadsRes] = await Promise.all([
          api.agents.list(),
          api.leads.list()
        ]);
        setAgents(agentsRes);
        setLeads(leadsRes);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getLeadCount = (agentId) => leads.filter((l) => l.assignedTo === agentId).length;

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold text-slate-800 mb-8">Agents</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="bg-white rounded-xl border border-slate-200 p-6 hover:border-slate-300 transition"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <User className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-slate-800">{agent.name}</h3>
                <p className="text-sm text-slate-500 mt-0.5">@{agent.username}</p>
                <div className="mt-4 flex items-center gap-2">
                  <span className="inline-flex px-3 py-1 rounded-lg bg-slate-100 text-slate-600 text-sm">
                    {getLeadCount(agent.id)} leads
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {agents.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          No agents yet. Add your first agent from the sidebar.
        </div>
      )}
    </div>
  );
}
