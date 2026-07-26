import React from 'react';
import { TICKET_STATUSES } from '../constants';

const STATUS_STYLES = {
  'Request Intake': 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  'In Progress': 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  'Waiting on Requester': 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  'Resolved': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
  'Closed': 'bg-slate-500/10 text-slate-400 border-slate-500/30',
};

export default function StatusBadge({ status }) {
  const isKnown = TICKET_STATUSES.includes(status);
  const style = isKnown ? STATUS_STYLES[status] : 'bg-slate-500/10 text-slate-400 border-slate-500/30';

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5"></span>
      {status}
    </span>
  );
}
