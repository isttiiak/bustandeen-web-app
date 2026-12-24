import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';
import { actionErrorText, serverReason } from './adminErrors.js';

const failed = (status: number, data: unknown) =>
  new AxiosError('x', 'ERR', undefined, undefined, { status, data } as AxiosResponse);

describe('admin error texts', () => {
  it("uses the server's words when they are written for people", () => {
    expect(actionErrorText(failed(409, { error: 'Already decided by someone else' }))).toBe(
      'Already decided by someone else'
    );
    expect(actionErrorText(failed(502, { error: 'The email was not sent.' }))).toBe(
      'The email was not sent.'
    );
    expect(
      serverReason(failed(400, { error: 'Validation failed', details: [{ message: 'Too long' }] }))
    ).toBe('Too long');
  });

  it('never shows a code or a crash text', () => {
    expect(actionErrorText(failed(403, { error: 'servant_only' }))).toBe(
      'Only the Servant can do this.'
    );
    for (const err of [
      failed(500, { error: 'Internal server error' }),
      failed(404, { error: 'some_code' }),
      failed(504, '<html>'),
      new Error('boom'),
    ]) {
      expect(actionErrorText(err)).toBe('That did not go through. Please try again.');
    }
  });

  it('says so when there was no answer', () => {
    expect(actionErrorText(new AxiosError('Network Error', 'ERR_NETWORK'))).toMatch(/No answer/);
  });

  it('stays quiet when the panel already says it', () => {
    for (const err of [
      failed(401, { error: 'admin_session_expired' }),
      failed(401, { error: 'admin_reauth_required' }),
      failed(403, { error: 'mfa_required' }),
      failed(429, {}),
      failed(503, { error: 'admin_unavailable' }),
    ]) {
      expect(actionErrorText(err)).toBeNull();
    }
  });
});
