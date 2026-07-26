import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TICKET_STATUSES } from '../constants';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import ReasonModal from '../components/ReasonModal';
import {
  ArrowLeft,
  UserCheck,
  UserX,
  MessageSquare,
  Send,
  Clock,
  Tag,
  AlertCircle,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

export default function TicketDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Comment state
  const [commentBody, setCommentBody] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  // Reason Modal state for Resolved/Closed transition
  const [reasonModalOpen, setReasonModalOpen] = useState(false);
  const [pendingTargetStatus, setPendingTargetStatus] = useState('');

  const fetchTicket = async () => {
    try {
      const res = await fetch(`/api/tickets/${id}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Failed to load ticket.');
        return;
      }
      const data = await res.json();
      setTicket(data.ticket);
    } catch (err) {
      console.error('Fetch ticket detail error:', err);
      setError('Network error loading ticket.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async () => {
    if (user?.role === 'support_agent' || user?.role === 'manager') {
      try {
        const res = await fetch('/api/users/agents');
        if (res.ok) {
          const data = await res.json();
          setAgents(data.agents || []);
        }
      } catch (err) {
        console.error('Fetch agents error:', err);
      }
    }
  };

  useEffect(() => {
    fetchTicket();
    fetchAgents();
  }, [id, user]);

  // Manual Assignment action
  const handleAssign = async (assigneeId) => {
    try {
      const res = await fetch(`/api/tickets/${id}/assign`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignee_id: assigneeId }),
      });
      if (res.ok) {
        const data = await res.json();
        setTicket(data.ticket);
      }
    } catch (err) {
      console.error('Assign error:', err);
    }
  };

  // Status transition request
  const handleStatusChangeRequest = (targetStatus) => {
    if (targetStatus === 'Resolved' || targetStatus === 'Closed') {
      setPendingTargetStatus(targetStatus);
      setReasonModalOpen(true);
    } else {
      executeStatusChange(targetStatus);
    }
  };

  // Execute Status transition
  const executeStatusChange = async (status, reason = '') => {
    try {
      const res = await fetch(`/api/tickets/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reason }),
      });
      if (res.ok) {
        fetchTicket(); // refresh ticket & comment list
        setReasonModalOpen(false);
      } else {
        const data = await res.json();
        alert(data.error || 'Status transition failed.');
      }
    } catch (err) {
      console.error('Status change error:', err);
    }
  };

  // Add Comment submit
  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;

    setCommentSubmitting(true);
    try {
      const res = await fetch(`/api/tickets/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: commentBody }),
      });
      if (res.ok) {
        setCommentBody('');
        fetchTicket(); // refresh comment history
      }
    } catch (err) {
      console.error('Submit comment error:', err);
    } finally {
      setCommentSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400">
        <div className="text-xs font-medium">Loading ticket details...</div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-400 text-sm">
          {error || 'Ticket not found.'}
        </div>
        <Link to="/" className="inline-flex items-center space-x-2 text-xs text-indigo-400 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Return to tickets</span>
        </Link>
      </div>
    );
  }

  const isStaff = user?.role === 'support_agent' || user?.role === 'manager';

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      
      {/* Navigation Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center space-x-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Tickets</span>
        </Link>

        <span className="text-xs font-mono text-slate-500">ID: {ticket.id}</span>
      </div>

      {/* Ticket Header & Metadata Card */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
        
        {/* Status, Priority & Badges */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-2 flex-wrap gap-y-1">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <span className="px-2.5 py-0.5 text-xs font-medium bg-slate-800 text-slate-300 rounded border border-slate-700">
              {ticket.category}
            </span>
          </div>

          <div className="text-xs text-slate-400 flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Created {new Date(ticket.created_at).toLocaleString()}</span>
          </div>
        </div>

        {/* Title & Description */}
        <div className="space-y-3">
          <h1 className="text-xl font-bold text-slate-100">{ticket.title}</h1>
          <div className="p-4 bg-slate-950/80 border border-slate-800/80 rounded-xl text-slate-200 text-xs leading-relaxed whitespace-pre-wrap">
            {ticket.description}
          </div>
        </div>

        {/* People Info: Reporter & Assignee */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-900/60 border border-slate-800/60 rounded-xl">
          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Reporter
            </span>
            <div className="text-xs font-semibold text-slate-200">{ticket.reporter?.name}</div>
            <div className="text-[11px] text-slate-400">{ticket.reporter?.email} ({ticket.reporter?.role})</div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Assigned Support Agent
            </span>
            {ticket.assignee ? (
              <div>
                <div className="text-xs font-semibold text-indigo-300">{ticket.assignee.name}</div>
                <div className="text-[11px] text-slate-400">{ticket.assignee.email}</div>
              </div>
            ) : (
              <div className="text-xs text-amber-400/90 italic flex items-center space-x-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Unassigned (Queue)</span>
              </div>
            )}
          </div>
        </div>

        {/* Staff Triage Control Panel (Assignment & Status Transition) */}
        {isStaff && (
          <div className="p-4 bg-indigo-950/20 border border-indigo-500/20 rounded-xl space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 flex items-center space-x-2">
              <UserCheck className="w-4 h-4" />
              <span>Support Staff Controls</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Manual Assignment Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Assign Support Agent
                </label>
                <select
                  value={ticket.assignee_id || ''}
                  onChange={(e) => handleAssign(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">-- Unassigned --</option>
                  {agents.map((ag) => (
                    <option key={ag.id} value={ag.id}>
                      {ag.name} ({ag.role})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  * Note: Assignment does not alter ticket status.
                </p>
              </div>

              {/* Status Transition Actions */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Move Status To:
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TICKET_STATUSES.map((st) => {
                    const isActive = ticket.status === st;
                    return (
                      <button
                        key={st}
                        onClick={() => handleStatusChangeRequest(st)}
                        disabled={isActive}
                        className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all ${
                          isActive
                            ? 'bg-indigo-600 text-white font-semibold cursor-default ring-1 ring-indigo-400'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>

      {/* Comment History & Add Comment Section */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-6">
        <div className="flex items-center space-x-2 border-b border-slate-800 pb-3">
          <MessageSquare className="w-4 h-4 text-indigo-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Discussion & Activity Log ({ticket.comments?.length || 0})
          </h2>
        </div>

        {/* Comment Timeline */}
        <div className="space-y-4">
          {ticket.comments?.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-2">No comments added yet.</p>
          ) : (
            ticket.comments.map((c) => (
              <div
                key={c.id}
                className="p-4 bg-slate-900/60 border border-slate-800/80 rounded-xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-200">{c.author?.name}</span>
                    <span className="px-1.5 py-0.2 text-[10px] rounded bg-slate-800 text-slate-400 border border-slate-700">
                      {c.author?.role}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500">
                    {new Date(c.created_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {c.body}
                </p>
              </div>
            ))
          )}
        </div>

        {/* Add Comment Form */}
        <form onSubmit={handleCommentSubmit} className="space-y-3 pt-4 border-t border-slate-800">
          <label className="block text-xs font-medium text-slate-300">
            Add Comment or Update Note
          </label>
          <textarea
            rows={3}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Type your response here..."
            className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-500"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={commentSubmitting || !commentBody.trim()}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-md transition-all flex items-center space-x-2"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{commentSubmitting ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Reason Modal for Status Transitions to Resolved/Closed */}
      <ReasonModal
        isOpen={reasonModalOpen}
        targetStatus={pendingTargetStatus}
        onClose={() => setReasonModalOpen(false)}
        onSubmit={(reason) => executeStatusChange(pendingTargetStatus, reason)}
      />

    </div>
  );
}
