import React from 'react';

const PRIORITY_STYLES = {
  High: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
  Medium: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  Low: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
};

export default function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Low;

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${style}`}>
      {priority}
    </span>
  );
}
