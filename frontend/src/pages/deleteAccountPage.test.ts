import { describe, it, expect } from 'vitest';
import en from '../locales/en/common.json';
import bn from '../locales/bn/common.json';
import { DELETED_KEYS, KEPT_KEYS } from './DeleteAccount.js';
import page from './DeleteAccount.tsx?raw';
import privacy from './Privacy.tsx?raw';
import panel from '../components/settings/DeleteAccountPanel.tsx?raw';
import prerender from '../../scripts/prerender.mjs?raw';

// The public /delete-account page (Google Play's account deletion link): it only
// explains, and points to the one deletion flow in Settings.
describe('Delete account page', () => {
  it.each([
    ['en', en],
    ['bn', bn],
  ])('%s has every line the page lists', (_lang, dict) => {
    const { deleted, kept } = dict.deleteAccountPage;
    for (const k of DELETED_KEYS) expect(deleted[k], k).toBeTruthy();
    for (const k of KEPT_KEYS) expect(kept[k], k).toBeTruthy();
  });

  it.each([
    ['en', en],
    ['bn', bn],
  ])('%s says the same about emails people sent us as Privacy', (_lang, dict) => {
    expect(dict.privacy.yourControl.body2).toContain(dict.deleteAccountPage.kept.inbox);
  });

  it('links to the delete account panel, and the panel scrolls to that link', () => {
    expect(page).toContain('to="/settings/erase#delete-account"');
    expect(panel).toContain("useScrollToHash('delete-account')");
  });

  it('has no form: nothing is deleted or requested by an email address alone', () => {
    expect(page).not.toMatch(/<(form|input|textarea|button)\b/);
  });

  it('is linked from Privacy and listed in the sitemap', () => {
    expect(privacy).toContain('to="/delete-account"');
    expect(prerender).toContain("path: '/delete-account'");
  });

  it('Privacy and Terms send people to Settings, not to the Profile page', () => {
    expect(en.privacy.yourControl.body2).toContain('at the bottom of Settings');
    expect(en.privacy.yourControl.body2).not.toContain('Profile');
    expect(en.terms.data.body1).not.toContain('Profile');
    expect(bn.privacy.yourControl.body2).toContain('সেটিংস');
    expect(bn.terms.data.body1).not.toContain('প্রোফাইল');
  });
});
