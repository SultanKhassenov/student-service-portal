import type { RequestStatus, Role } from './types.js';

interface Transition {
  to: RequestStatus;
  roles: readonly Role[];
}

/**
 * Request lifecycle state machine.
 * Every status change is validated against this table on the server,
 * so the client can never force an illegal transition.
 */
export const TRANSITIONS: Record<RequestStatus, readonly Transition[]> = {
  submitted: [
    { to: 'in_review', roles: ['advisor', 'admin'] },
    { to: 'rejected', roles: ['advisor', 'admin'] },
    { to: 'closed', roles: ['student', 'admin'] },
  ],
  in_review: [
    { to: 'needs_info', roles: ['advisor', 'admin'] },
    { to: 'approved', roles: ['advisor', 'admin'] },
    { to: 'rejected', roles: ['advisor', 'admin'] },
  ],
  needs_info: [
    { to: 'in_review', roles: ['student', 'advisor', 'admin'] },
    { to: 'closed', roles: ['student', 'admin'] },
  ],
  approved: [{ to: 'closed', roles: ['advisor', 'admin'] }],
  rejected: [{ to: 'closed', roles: ['advisor', 'admin'] }],
  closed: [],
};

export const RESOLVED_STATUSES: readonly RequestStatus[] = ['approved', 'rejected'];

export function isKnownTransition(from: RequestStatus, to: RequestStatus): boolean {
  return TRANSITIONS[from].some((t) => t.to === to);
}

export function canTransition(from: RequestStatus, to: RequestStatus, role: Role): boolean {
  return TRANSITIONS[from].some((t) => t.to === to && t.roles.includes(role));
}

export function allowedTransitions(from: RequestStatus, role: Role): RequestStatus[] {
  return TRANSITIONS[from].filter((t) => t.roles.includes(role)).map((t) => t.to);
}
