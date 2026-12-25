import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Bars3Icon, MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { BrandMark } from './BrandMark.js';
import { useAdminStore } from '../store/useAdminStore.js';
import { useAdminQueue } from '../hooks/useAdminStats.js';
import { useEscapeKey } from '../hooks/useEscapeKey.js';
import AdminConfirm from './admin/AdminConfirm.js';
import AdminMenu from './admin/AdminMenu.js';
import AdminSearch from './admin/AdminSearch.js';
import { openDialogs } from './admin/openDialogs.js';
import { PanelHidden } from './admin/panelHidden.js';
import PracticeBanner from '../practice/PracticeBanner.js';
import AdminSessionEnding from './admin/AdminSessionEnding.js';

const SEARCH_KEYS = /Mac|iP(hone|ad)/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

/**
 * The admin panel's OWN chrome — deliberately never the main app's Navbar
 * (see App.tsx's isAdminPage gating). That was the root cause of a real
 * incident: the main Navbar rendered on top of /admin pages, and its logo
 * link went to "/", which renders whichever regular app account happens to
 * be cached in this browser's normal (non-admin) Firebase session — nothing
 * to do with who is signed into the admin panel. An admin clicking what
 * looked like "Home" landed on a completely different person's dashboard.
 * This layout's own "Home" link only ever goes to /admin, and leaving to the
 * public site is a distinct, explicitly-labeled action that opens in a new
 * tab, never something a stray click can trigger by accident.
 *
 * Wide screens: a sidebar that stays. Below `lg`: one line with a Menu
 * button, and the same menu over the page.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const isServant = useAdminStore((s) => s.role === 'servant');
  const waiting = Object.values(useAdminQueue().data?.counts ?? {}).some((n) => n > 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { key } = useLocation();
  const [searching, setSearching] = useState(false);
  const hidden = useContext(PanelHidden);

  useEffect(() => setMenuOpen(false), [key]);
  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButton.current?.focus();
  }, []);
  useEscapeKey(closeMenu, menuOpen && !searching);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      // The browser has its own use for it: never both.
      e.preventDefault();
      // Not over another dialog, or while the gate asks for the password.
      if (!hidden && openDialogs.length === 0) setSearching(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hidden]);

  const brand = (
    <Link
      to="/admin"
      className={`flex min-h-[44px] items-center gap-2 font-display text-base font-bold ${
        isServant ? 'text-brand-gold' : 'text-brand-emerald'
      }`}
    >
      <BrandMark variant="small" className="w-6 h-6" />
      Bustandeen Admin
    </Link>
  );

  return (
    <div className="min-h-screen bg-brand-void lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-brand-deep focus:px-4 focus:py-3 focus:text-sm focus:text-white"
      >
        Skip to the page
      </a>
      <aside className="sticky top-0 hidden h-screen overflow-y-auto border-r border-brand-border bg-brand-deep lg:flex lg:flex-col">
        <div className="px-5 pt-3">{brand}</div>
        <div className="px-2.5 pt-2">
          <button
            type="button"
            onClick={() => setSearching(true)}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-control border border-brand-border bg-brand-surface px-3 text-sm text-white/85 hover:text-white"
          >
            <MagnifyingGlassIcon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            Search
            <kbd className="ml-auto font-sans text-xs text-white/70">{SEARCH_KEYS}</kbd>
          </button>
        </div>
        <div className="flex-1">
          <AdminMenu />
        </div>
      </aside>
      <div className="min-w-0">
        <div className="sticky top-0 z-20">
          <header className="flex items-center justify-between border-b border-brand-border bg-brand-deep pl-4 pr-1.5 lg:hidden">
            {brand}
            <button
              type="button"
              onClick={() => setSearching(true)}
              aria-label="Search"
              className="ml-auto grid h-11 w-11 place-items-center rounded-control text-white"
            >
              <MagnifyingGlassIcon className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              ref={menuButton}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="admin-menu"
              className="flex min-h-[44px] items-center gap-2 rounded-control px-3 text-sm font-medium text-white"
            >
              {waiting && !menuOpen && (
                <span className="h-2 w-2 rounded-full bg-brand-gold">
                  <span className="sr-only">Something is waiting.</span>
                </span>
              )}
              {menuOpen ? (
                <XMarkIcon className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Bars3Icon className="w-5 h-5" aria-hidden="true" />
              )}
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </header>
          <PracticeBanner />
          <AdminSessionEnding />
          {menuOpen && (
            <div
              id="admin-menu"
              className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] overflow-y-auto overscroll-contain bg-brand-deep lg:hidden"
            >
              <AdminMenu />
            </div>
          )}
        </div>
        {/* Under the open menu the page keeps its place and its text, but
            Tab cannot walk into it. */}
        <main
          id="admin-main"
          tabIndex={-1}
          className={`outline-none ${menuOpen ? 'invisible lg:visible' : ''}`}
        >
          {children}
        </main>
      </div>
      {searching && <AdminSearch onClose={() => setSearching(false)} />}
      <AdminConfirm />
    </div>
  );
}
