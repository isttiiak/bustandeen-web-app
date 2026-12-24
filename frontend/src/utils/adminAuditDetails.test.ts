import { describe, expect, it } from 'vitest';
import { auditDetails, AUDIT_DETAIL_MAX } from './adminAuditDetails.js';

describe('auditDetails (U8.6, E23)', () => {
  it('is empty without metadata', () => {
    expect(auditDetails(undefined)).toEqual([]);
    expect(auditDetails({})).toEqual([]);
  });

  it('names each value in plain words and skips empty ones', () => {
    expect(
      auditDetails({ amount: 1500, description: 'Hosting', note: '', x: null, backupCodesLeft: 0 })
    ).toEqual(['Amount: 1,500 BDT', 'For: Hosting', 'Backup codes left: 0']);
    expect(auditDetails({ ansarDomain: 'general', someNewKey: [1, 2] })).toEqual([
      'Area: Zikr, feedback and broadcast',
      'Some new key: 1, 2',
    ]);
  });

  it('writes a flag as a sentence, and only when it is true', () => {
    expect(auditDetails({ emailFailed: true, usedBackupCode: false })).toEqual([
      'The email did not go out',
    ]);
    expect(auditDetails({ cleared: false })).toEqual(['Cleared: no']);
  });

  it('shows a reference check before and after', () => {
    const before = { status: 'source-verified', by: 'Istiak', date: '2026-12-01' };
    const after = { status: 'scholar-confirmed', by: 'Shaykh A', date: '2026-12-20', note: '' };
    expect(auditDetails({ before, after })).toEqual([
      'Was: checked at the source, by Istiak, 2026-12-01',
      'Now: confirmed by a scholar, by Shaykh A, 2026-12-20',
    ]);
    expect(auditDetails({ before: null, after })).toHaveLength(1);
  });

  it('cuts long values, and is not confused by a key like toString', () => {
    expect(auditDetails({ toString: 'x'.repeat(AUDIT_DETAIL_MAX + 50) })).toEqual([
      `To string: ${'x'.repeat(AUDIT_DETAIL_MAX)}…`,
    ]);
  });
});
