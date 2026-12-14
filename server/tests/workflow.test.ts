import { describe, expect, it } from 'vitest';
import { likePattern } from '../src/db/connection.js';
import { allowedTransitions, canTransition, isKnownTransition } from '../src/domain/workflow.js';

describe('Workflow state machine', () => {
  it('allows advisors and admins to move submitted requests to in_review', () => {
    expect(canTransition('submitted', 'in_review', 'advisor')).toBe(true);
    expect(canTransition('submitted', 'in_review', 'admin')).toBe(true);
  });

  it('prevents students from approving or rejecting their own requests', () => {
    expect(canTransition('submitted', 'in_review', 'student')).toBe(false);
    expect(canTransition('in_review', 'approved', 'student')).toBe(false);
    expect(canTransition('in_review', 'rejected', 'student')).toBe(false);
  });

  it('allows students to withdraw submitted requests or resubmit after needs_info', () => {
    expect(canTransition('submitted', 'closed', 'student')).toBe(true);
    expect(canTransition('needs_info', 'in_review', 'student')).toBe(true);
  });

  it('blocks transitions out of terminal closed status', () => {
    expect(isKnownTransition('closed', 'submitted')).toBe(false);
    expect(allowedTransitions('closed', 'admin')).toEqual([]);
  });
});

describe('SQL LIKE pattern escaping', () => {
  it('escapes %, _ and backslash literally', () => {
    expect(likePattern('100%_test\\x')).toBe('%100\\%\\_test\\\\x%');
  });
});
