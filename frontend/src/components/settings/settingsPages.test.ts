import { describe, expect, it } from 'vitest';
import en from '../../locales/en/common.json';
import bn from '../../locales/bn/common.json';
import routes from '../../routes.tsx?raw';
import { isSettingsPage, movedSettingsLink, SETTINGS_PAGES } from './settingsPages.js';

const lookup = (dict: unknown, key: string): unknown =>
  key.split('.').reduce<unknown>((n, part) => (n as Record<string, unknown>)?.[part], dict);

describe('the small pages of Settings', () => {
  it('each has a name in both languages', () => {
    for (const { titleKey } of Object.values(SETTINGS_PAGES)) {
      expect(lookup(en, titleKey), titleKey).toBeTruthy();
      expect(lookup(bn, titleKey), titleKey).toMatch(/[ঀ-৿]/);
    }
  });

  it('a guest gets only what is kept on the device', () => {
    const open = Object.entries(SETTINGS_PAGES).flatMap(([id, p]) => (p.guest ? [id] : []));
    expect(open.sort()).toEqual(['dates', 'home', 'location', 'look', 'musafir', 'privacy']);
    expect(routes).toMatch(/<Protected guest={<Settings \/>}>\s*<Settings \/>/);
    expect(routes).toMatch(/<Protected guest={<SettingsPage \/>}>\s*<SettingsPage \/>/);
  });

  it('knows its own pages only', () => {
    expect(isSettingsPage('look')).toBe(true);
    for (const id of ['', 'admin', 'toString', '__proto__'])
      expect(isSettingsPage(id), id).toBe(false);
  });

  it('old links into the long page lead to where their part lives now, hash kept', () => {
    const item = '#zikr-lib-0123456789abcdef01234567';
    expect(movedSettingsLink('#delete-account')).toBe('/settings/erase#delete-account');
    expect(movedSettingsLink('#nudge-history')).toBe('/settings/erase#nudge-history');
    expect(movedSettingsLink(item)).toBe(`/settings/zikr-library${item}`);
    for (const other of ['', '#', '#other', '#zikr-lib-nope', '#delete-account/../x'])
      expect(movedSettingsLink(other), other).toBeNull();
  });
});
