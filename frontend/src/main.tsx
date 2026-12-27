// Core before anything reads the saved place (src/coreHost.ts).
import './coreHost.js';
// Then: a demo whose tab was closed puts the device's settings back before
// any store reads them (U9).
import './utils/demoRestoreBoot.js';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { LazyMotion } from 'framer-motion';
import { QueryClient } from '@tanstack/react-query';
import {
  PersistQueryClientProvider,
  removeOldestQuery,
} from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import App from './App.js';
import { i18nReady } from './i18n.js';
import './fonts.js';
import './styles.css';
import './styles/global.css';
import ThemeInit from './components/ThemeInit.js';
import UiInit, { MotionPrefs } from './components/UiInit.js';
import ErrorBoundary from './components/ErrorBoundary.js';
import { idbGet, idbSet, idbRemove } from './utils/idbCache.js';
import { shouldPersistQuery } from './utils/persistPolicy.js';
import { salatToday } from './utils/salatDay.js';
import { useAuthStore } from './store/useAuthStore.js';
import { initPwaUpdates } from './pwaUpdate.js';
import { initStaleChunkReload } from './utils/staleChunkReload.js';
import { initAnalytics } from './utils/analytics.js';
import { mountConsentBanner } from './utils/consentBanner.js';
import {
  fastDate,
  loadZoneLookup,
  readSavedPlace,
  migratePrayerDefaultsOnce,
} from '@bustandeen/core';
import { initErrorReporting } from './utils/errorReporting.js';
import { API_BASE } from './lib/api.js';
import { applyBanglaFont } from './utils/banglaFont.js';
import { retireAdminSession } from './utils/retireAdminSession.js';

initErrorReporting(API_BASE);
// The admin panel moved to admin.bustandeen.com (v5.163.0): drop its old sign-in here.
retireAdminSession(import.meta.env.VITE_FIREBASE_API_KEY);
initStaleChunkReload();
initPwaUpdates();
initAnalytics();
mountConsentBanner();
// Before the first render, so no screen ever shows a timetable that then jumps.
migratePrayerDefaultsOnce();
applyBanglaFont();
// The saved place's clock zone (far-zone fix): a small on-device map, loaded
// in the background; until it arrives the day comes from an estimate.
if (readSavedPlace()) void loadZoneLookup();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 2-minute stale time — reduces redundant refetches while keeping data fresh.
      staleTime: 2 * 60_000,
      // Don't refetch just because the user switched tabs — this was flooding the
      // rate limiter. Explicit invalidation (after mutations) keeps data current.
      refetchOnWindowFocus: false,
      // One retry on failure, then surface the error.
      retry: 1,
      // Cache entries survive 24h so the localStorage persister below can
      // restore them on reload — stats paint INSTANTLY from last-known values
      // while fresh data revalidates in the background (stale-while-revalidate).
      gcTime: 24 * 60 * 60_000,
    },
  },
});

// Persist the query cache to IndexedDB: on a hard reload the app paints
// yesterday's numbers immediately instead of spinners, then refetches.
// Only what utils/persistPolicy.ts names is saved. IndexedDB instead of
// localStorage: an async store avoids both the ~5MB localStorage ceiling and
// blocking the main thread on every throttled write.
const persister = createAsyncStoragePersister({
  storage: { getItem: idbGet, setItem: idbSet, removeItem: idbRemove },
  key: 'bustandeen_rq_cache',
  throttleTime: 2_000,
  // If storage is full, drop the oldest queries instead of giving up.
  retry: removeOldestQuery,
});

// One-time cleanup: the cache used to live in localStorage under this same
// key. It's disposable (just refetches on miss), so no migration — just
// reclaim the quota it was using.
try {
  localStorage.removeItem('bustandeen_rq_cache');
} catch {
  /* ignore */
}

// After the detected language's strings have loaded (Bangla is its own chunk,
// see i18n.ts). If that load fails, render anyway: i18next falls back to the
// bundled English.
// Animation features (about 15 KB compressed) load after the app starts:
// components import `m as motion` (eslint enforces it), and `strict` throws if
// a full `motion` component ever slips back in. Until the features arrive,
// elements show their `initial` state (audit PERF-01 follow-up).
const loadMotionFeatures = () => import('./motionFeatures.js').then((mod) => mod.default);

const render = () =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <PersistQueryClientProvider
        client={queryClient}
        persistOptions={{
          persister,
          maxAge: 24 * 60 * 60 * 1000,
          // Bump to invalidate every persisted cache after a breaking shape change.
          // v2: drops the copies saved before cycle data stopped being persisted.
          // v3: drops the copies that held friends' rows and past worship days.
          buster: 'v3',
          // What may be saved, and why the rest is not: utils/persistPolicy.ts.
          dehydrateOptions: {
            shouldDehydrateQuery: (q) =>
              shouldPersistQuery(q.queryKey, q.state.status, useAuthStore.getState().isDemoMode, {
                salat: salatToday(),
                fasting: fastDate(),
              }),
            // By default a change paused offline is saved with its values (a due
            // date, body stats). After a reload it could not be sent anyway.
            shouldDehydrateMutation: () => false,
          },
        }}
      >
        <LazyMotion features={loadMotionFeatures} strict>
          <MotionPrefs>
            <BrowserRouter>
              <ThemeInit />
              <UiInit />
              <ErrorBoundary>
                <App />
              </ErrorBoundary>
            </BrowserRouter>
          </MotionPrefs>
        </LazyMotion>
        <ReactQueryDevtools initialIsOpen={false} />
      </PersistQueryClientProvider>
    </React.StrictMode>
  );
void i18nReady.then(render, render);
