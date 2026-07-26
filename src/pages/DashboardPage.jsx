import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TICKET_STATUSES } from '../constants';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import {
  LayoutDashboard,
  Inbox,
  Clock,
  HelpCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  UserCheck,
  ChevronRight,
  RefreshCw,
  Layers
} from 'lucide-react';

const STATUS_ICONS = {
  'Request Intake': Inbox,
  'In Progress': Clock,
  'Waiting on Requester': HelpCircle,
  'Resolved': CheckCircle2,
  'Closed': XCircle,
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [resStats, resAgents] = await Promise.all([
        fetch('/api/dashboard/stats'),
        fetch('/api/users/agents'),
      ]);

      if (resStats.ok) {
        const dataStats = await resStats.json();
        setStats(dataStats);
      }
      if (resAgents.ok) {
        const dataAgents = await resAgents.json();
        setAgents(dataAgents.agents || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleQuickAssign = async (ticketId, assigneeId) => {
    try {
      const res = await fetch(`/api/tickets/${ticketId}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignee_id: assigneeId }),
      });
      if (res.ok) {
        fetchDashboardData(); // Refresh queue and metrics
      }
    } catch (err) {
      console.error('Quick assign error:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />
          <span className="text-xs font-medium">Loading manager dashboard metrics...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center space-x-2">
            <LayoutDashboard className="w-6 h-6 text-purple-400" />
            <span>Manager & Agent Visibility Dashboard</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time status breakdown metrics and unassigned ticket queue management
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            onClick={fetchDashboardData}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Metrics</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid: Ticket counts per Status Enum */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {TICKET_STATUSES.map((status) => {
          const IconComponent = STATUS_ICONS[status] || Layers;
          const count = stats?.statusCounts?.[status] || 0;

          return (
            <div
              key={status}
              className="glass-panel p-5 rounded-2xl border border-slate-800 hover:border-slate-700 transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{status}</span>
                <div className="p-2 bg-slate-800/80 rounded-xl border border-slate-700/60">
                  <IconComponent className="w-4 h-4 text-indigo-400" />
                </div>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-slate-100">{count}</span>
                <span className="text-[10px] text-slate-500 font-mono">
                  {stats?.totalTickets ? Math.round((count / stats.totalTickets) * 100) : 0}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unassigned Tickets Queue */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-slate-100">
              Unassigned Tickets Queue
            </h2>
            <span className="px-2.5 py-0.5 text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 rounded-full">
              {stats?.unassignedCount || 0} pending
            </span>
          </div>

          <span className="text-xs text-slate-400 hidden sm:inline">
            Assign tickets to agents directly below
          </span>
        </div>

        {stats?.unassignedTickets?.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 italic bg-slate-950/40 rounded-xl border border-slate-800/60">
            🎉 All support tickets are currently assigned! No unassigned tickets in queue.
          </div>
        ) : (
          <div className="space-y-3">
            {stats?.unassignedTickets?.map((t) => (
              <div
                key={t.id}
                className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-700 transition-colors"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                    <StatusBadge status={t.status} />
                    <PriorityBadge priority={t.priority} />
                    <span className="px-2 py-0.5 text-[11px] font-medium bg-slate-800 text-slate-300 rounded border border-slate-700">
                      {t.category}
                    </span>
                  </div>

                  <Link
                    to={`/tickets/${t.id}`}
                    className="text-sm font-semibold text-slate-100 hover:text-indigo-400 transition-colors block"
                  >
                    {t.title}
                  </Link>

                  <div className="text-[11px] text-slate-400">
                    Reporter: <strong className="text-slate-300">{t.reporter?.name}</strong> • Submitted {new Date(t.created_at).toLocaleString()}
                  </div>
                </div>

                {/* Quick Assign Action */}
                <div className="flex items-center space-x-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
                  <button
                    onClick={() => handleQuickAssign(t.id, user.id)}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg shadow transition-all flex items-center space-x-1"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Assign to Me</span>
                  </button>

                  <select
                    onChange={(e) => {
                      if (e.target.value) handleQuickAssign(t.id, e.target.value);
                    }}
                    defaultValue=""
                    className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="" disabled>Assign to agent...</option>
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({ag.role})
                      </option>
                    ))}
                  </select>

                  <Link
                    to={`/tickets/${t.id}`}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
