import crypto from 'crypto';
import { deriveKeys } from './fieldCrypto.js';

/**
 * The signed part of an "unsubscribe" link: which account it belongs to, and
 * proof that we wrote it. It can only turn update emails off or on for that one
 * account, so it never expires: a link in a year-old email must still work.
 * Signed under a key derived from FIELD_ENCRYPTION_KEY; a retired key still
 * listed in FIELD_ENCRYPTION_KEY_PREVIOUS keeps its old links working.
 */
const LABEL = 'email-unsubscribe';

const sign = (body: string, key: Buffer) => crypto.createHmac('sha256', key).update(body).digest();

export function unsubscribeToken(uid: string): string {
  const body = Buffer.from(uid, 'utf8').toString('base64url');
  return `${body}.${sign(body, deriveKeys(LABEL)[0]).toString('base64url')}`;
}

/** The account a token was written for, or null when we did not write it. */
export function readUnsubscribeToken(token: string): string | null {
  const [body, mac, extra] = token.split('.');
  if (!body || !mac || extra !== undefined) return null;
  const got = Buffer.from(mac, 'base64url');
  const ok = deriveKeys(LABEL).some((key) => {
    const want = sign(body, key);
    return got.length === want.length && crypto.timingSafeEqual(got, want);
  });
  return ok ? Buffer.from(body, 'base64url').toString('utf8') : null;
}
