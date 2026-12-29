import { describe, expect, it } from 'vitest';
import { auditTargetPath } from './AuditTarget';

describe('audit target links', () => {
  it('does not guess routes for historical or attachment target types', () => {
    expect(auditTargetPath({ targetType: null, targetKey: '4' })).toBeNull();
    expect(auditTargetPath({ targetType: 'feedback-attachment', targetKey: '4' })).toBeNull();
    expect(auditTargetPath({ targetType: 'unknown', targetKey: '4' })).toBeNull();
  });

  it('encodes target keys as one route segment', () => {
    expect(auditTargetPath({ targetType: 'exports', targetKey: 'abc/?x' })).toBe(
      '/operations/exports/abc%2F%3Fx',
    );
  });
});
