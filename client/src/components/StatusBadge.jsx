import React from 'react';

const STATUS_MAP = {
  Completed: 'bg-success-subtle text-success',
  Complete: 'bg-success-subtle text-success',
  SUCCESS: 'bg-success-subtle text-success',
  Active: 'bg-success-subtle text-success',
  Healthy: 'bg-success-subtle text-success',
  Approved: 'bg-success-subtle text-success',

  'In Progress': 'bg-primary-subtle text-primary',
  Backup: 'bg-primary-subtle text-primary',
  Onboarding: 'bg-info-subtle text-info',
  'Requirements Received': 'bg-info-subtle text-info',

  Pending: 'bg-warning-subtle text-warning',
  'Under Review': 'bg-warning-subtle text-warning',
  New: 'bg-secondary-subtle text-secondary',
  RateLimited: 'bg-warning-subtle text-warning',
  ALERT: 'bg-warning-subtle text-warning',

  FAILURE: 'bg-danger-subtle text-danger',
  Exhausted: 'bg-danger-subtle text-danger',
  Invalid: 'bg-danger-subtle text-danger',
  Failed: 'bg-danger-subtle text-danger',
  Inactive: 'bg-secondary-subtle text-secondary',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_MAP[status] || 'bg-secondary-subtle text-secondary';
  return <span className={`badge rounded-pill fw-semibold px-2 py-1 ${cls}`}>{status}</span>;
}
