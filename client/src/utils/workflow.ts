import type { RequestStatus, Role } from '../types';

export const STATUS_LABELS: Record<RequestStatus, string> = {
  submitted: 'Submitted',
  in_review: 'In Review',
  needs_info: 'Needs Info',
  approved: 'Approved',
  rejected: 'Rejected',
  closed: 'Closed',
};

const TRANSITIONS: Record<RequestStatus, Array<{ to: RequestStatus; roles: Role[]; label: string }>> = {
  submitted: [
    { to: 'in_review', roles: ['advisor', 'admin'], label: 'Start Review' },
    { to: 'rejected', roles: ['advisor', 'admin'], label: 'Reject' },
    { to: 'closed', roles: ['student', 'admin'], label: 'Withdraw / Close' },
  ],
  in_review: [
    { to: 'needs_info', roles: ['advisor', 'admin'], label: 'Request Info' },
    { to: 'approved', roles: ['advisor', 'admin'], label: 'Approve' },
    { to: 'rejected', roles: ['advisor', 'admin'], label: 'Reject' },
  ],
  needs_info: [
    { to: 'in_review', roles: ['student', 'advisor', 'admin'], label: 'Resubmit for Review' },
    { to: 'closed', roles: ['student', 'admin'], label: 'Close' },
  ],
  approved: [{ to: 'closed', roles: ['advisor', 'admin'], label: 'Archive / Close' }],
  rejected: [{ to: 'closed', roles: ['advisor', 'admin'], label: 'Archive / Close' }],
  closed: [],
};

export function getAllowedTransitions(status: RequestStatus, role: Role) {
  return TRANSITIONS[status].filter((t) => t.roles.includes(role));
}

export function formatRelativeDate(iso: string): string {
  const diffSec = Math.floor((Date.now() - Date.parse(iso)) / 1000);
  if (Number.isNaN(diffSec) || diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
