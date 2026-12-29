// The small pages under /settings. The main list (pages/Settings.tsx) links to
// them, pages/SettingsPage.tsx shows them, and RouteTitle names the browser tab.

export const SETTINGS_PAGES = {
  location: { titleKey: 'settings.prayerLocation', guest: true },
  look: { titleKey: 'settings.main.look', guest: true },
  home: { titleKey: 'settings.homeSection', guest: true },
  musafir: { titleKey: 'musafir.settingsTitle', guest: true },
  dates: { titleKey: 'settings.main.dates', guest: true },
  'zikr-library': { titleKey: 'settings.zikrLibrary', guest: false },
  backup: { titleKey: 'settings.main.backup', guest: false },
  'fresh-start': { titleKey: 'freshStart.title', guest: false },
  privacy: { titleKey: 'settings.main.privacy', guest: true },
  erase: { titleKey: 'settings.main.erase', guest: false },
} as const satisfies Record<string, { titleKey: string; guest: boolean }>;

export type SettingsPageId = keyof typeof SETTINGS_PAGES;

export const isSettingsPage = (id: string): id is SettingsPageId =>
  Object.prototype.hasOwnProperty.call(SETTINGS_PAGES, id);

export const settingsPath = (id: SettingsPageId): string => `/settings/${id}`;

/** Settings was one long page until v5.247.0, and links into it are still out there (emails we
 * sent, bookmarks). Where such a `/settings#…` link lives now, or null for any other hash. */
export function movedSettingsLink(hash: string): string | null {
  if (hash === '#delete-account' || hash === '#nudge-history') return settingsPath('erase') + hash;
  if (/^#zikr-lib-[a-f0-9]{24}$/.test(hash)) return settingsPath('zikr-library') + hash;
  return null;
}
