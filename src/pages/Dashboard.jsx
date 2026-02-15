import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { Users, LayoutList, TrendingUp, TrendingDown } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [leads, setLeads] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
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
    if (user) load();
  }, [user, isAdmin]);

  const myLeads = isAdmin ? leads : leads.filter((l) => l.assignedTo === user?.id);
  const statusCounts = myLeads.reduce((acc, l) => {
    acc[l.status] = (acc[l.status] || 0) + 1;
    return acc;
  }, {});

  const won = statusCounts['won'] || 0;
  const lost = statusCounts['lost'] || 0;
  const active = myLeads.length - won - lost;

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse text-slate-500">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold text-slate-800 mb-8">
        Welcome back, {user?.name}
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Total Leads</p>
              <p className="text-2xl font-semibold text-slate-800 mt-1">{myLeads.length}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center">
              <LayoutList className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>
        {isAdmin && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500">Agents</p>
                <p className="text-2xl font-semibold text-slate-800 mt-1">{agents.length}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
        )}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Active</p>
              <p className="text-2xl font-semibold text-slate-800 mt-1">{active}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">Won / Lost</p>
              <p className="text-2xl font-semibold text-slate-800 mt-1">
                {won} / {lost}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
              <TrendingDown className="w-6 h-6 text-slate-600" />
            </div>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-medium text-slate-800 mb-4">Pipeline by Status</h2>
        <div className="flex flex-wrap gap-4">
          {Object.entries(statusCounts).map(([status, count]) => (
            <div
              key={status}
              className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 capitalize"
            >
              {status}: {count}
            </div>
          ))}
          {Object.keys(statusCounts).length === 0 && (
            <p className="text-slate-500">No leads yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
