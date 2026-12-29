import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../store/useUiStore.js';
import Seo from './Seo.js';
import { isSettingsPage, SETTINGS_PAGES } from './settings/settingsPages.js';

/** Pages that set no title of their own. Without this they kept the title of
 *  whichever page was open before them (Profile was called "Salat Tracker"). */
const TITLE_KEYS: Record<string, string> = {
  '/home': 'nav.home',
  '/friends': 'nav.friends',
  '/settings': 'nav.settings',
  '/profile': 'nav.myProfile',
  '/contact': 'nav.contactUs',
  '/salat/analytics': 'nav.salatAnalytics',
  '/fasting/analytics': 'nav.fastingAnalytics',
  '/zikr/analytics': 'nav.zikrAnalytics',
  '/ramadan': 'ramadan.title',
  '/ramadan/analytics': 'ramadanAnalytics.title',
  '/quran': 'nav.quranHabit',
  '/quran/khatam': 'quranTabs.khatam',
  '/quran/read': 'quranBrowse.title',
  '/quran/listen': 'quranTabs.listen',
  '/quran/analytics': 'quranTabs.analytics',
  '/quran/bookmarks': 'quranTabs.saved',
  '/quran/hifz': 'quranTabs.hifz',
  '/login': 'nav.signIn',
  '/signup': 'authSignUp.createAccount',
};

export function RouteTitle({ signedIn }: { signedIn: boolean }) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const discreet = useUiStore((s) => s.discreetMode);

  const title = (() => {
    if (pathname === '/') return signedIn ? 'Bustandeen' : null; // a guest is on the way to /home
    // Browser history is a shared screen too: discreet mode hides the name there.
    if (pathname.startsWith('/cycle')) {
      return t(discreet ? 'nav.wellness' : 'nav.rayhanahCycle');
    }
    const settingsPage = pathname.replace(/^\/settings\//, '');
    if (isSettingsPage(settingsPage) && settingsPage !== pathname)
      return `${t(SETTINGS_PAGES[settingsPage].titleKey)} · ${t('nav.settings')}`;
    const key = TITLE_KEYS[pathname];
    if (!key) return null;
    const own = t(key);
    return pathname.startsWith('/quran/') ? `${own} · ${t('quranTabs.quran')}` : own;
  })();

  return title ? <Seo title={title} description={t('seo.appDescription')} path={pathname} /> : null;
}
