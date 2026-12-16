import React from 'react';

const STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  New: 'bg-purple-50 text-purple-700 border-purple-200',
  Onboarding: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Active: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  admin: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  user: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function StatusBadge({ value, className = '' }) {
  const style = STYLES[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {value}
    </span>
  );
}
