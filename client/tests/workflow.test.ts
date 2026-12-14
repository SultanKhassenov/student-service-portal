import { describe, expect, it } from 'vitest';
import { getAllowedTransitions, STATUS_LABELS } from '../src/utils/workflow';

describe('Client workflow helpers', () => {
  it('returns advisor actions for submitted requests', () => {
    const actions = getAllowedTransitions('submitted', 'advisor').map((a) => a.to);
    expect(actions).toEqual(['in_review', 'rejected']);
  });

  it('allows students to withdraw submitted requests or resubmit after needs_info', () => {
    expect(getAllowedTransitions('submitted', 'student').map((a) => a.to)).toEqual(['closed']);
    expect(getAllowedTransitions('needs_info', 'student').map((a) => a.to)).toEqual(['in_review', 'closed']);
  });

  it('provides human-readable labels for all request statuses', () => {
    expect(STATUS_LABELS.in_review).toBe('In Review');
    expect(STATUS_LABELS.needs_info).toBe('Needs Info');
  });
});
