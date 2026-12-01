import { readFileSync } from 'fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { coreFs, coreResolve } from './coreAlias.js';

// Root package.json is the single source of truth for the app version
// (frontend/backend/root package.json versions are kept in sync manually on
// each release) — read at build time so the footer never drifts from it.
export const rootPkg = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf-8')
) as {
  version: string;
};

/**
 * Emits `app-shell.html`: an exact copy of the built index.html, before the
 * service-worker precache manifest is generated (so it is precached).
 *
 * Why two files (audit SEO-01): scripts/prerender.mjs writes the prerendered
 * landing page INTO dist/index.html, so `/` has real content for search
 * engines and first-time visitors. Every other app route must still get the
 * EMPTY shell (or it would flash the landing page), so /vercel.json's
 * catch-all rewrite and the SW's offline navigation fallback both point at
 * app-shell.html instead.
 */
/**
 * fontsource's per-subset files (`bengali-400.css`, `latin-400.css`...) have no
 * `unicode-range`, so the browser had to download a face to learn it lacks a
 * glyph: every emoji on an English page pulled in all three Hind Siliguri
 * weights (214 KB, audit PERF-01). This copies each subset's range from the
 * package's per-weight file (`400.css`), which has them. Only the UI faces:
 * the Arabic faces (Amiri, Scheherazade New) are left exactly as they were,
 * because a range there would move the spaces in Quran text to another font.
 */
export function fontsourceUnicodeRanges(): Plugin {
  const file =
    /@fontsource\/(hind-siliguri|plus-jakarta-sans|el-messiri)\/(bengali|latin|latin-ext)-(\d+)\.css$/;
  return {
    name: 'bustandeen:fontsource-unicode-ranges',
    enforce: 'pre',
    transform(code, id) {
      const m = file.exec(id.split('?')[0] ?? '');
      if (!m || code.includes('unicode-range')) return null;
      const [, family, subset, weight] = m;
      const perWeight = readFileSync(id.split('?')[0]!.replace(/[^/]+$/, `${weight}.css`), 'utf8');
      const block = perWeight
        .split('/* ')
        .find((b) => b.startsWith(`${family}-${subset}-${weight}-normal */`));
      const range = block && /unicode-range:[^;]+;/.exec(block)?.[0];
      if (!range) throw new Error(`No unicode-range for ${family} ${subset} ${weight}`);
      return { code: code.replace(/\}\s*$/, `  ${range}\n}\n`), map: null };
    },
  };
}

/**
 * Serves admin.html for /admin and /admin/* in `vite` and `vite preview`, the
 * way vercel.json does on previews (production sends bustandeen.com/admin to
 * admin.bustandeen.com, which serves it for every /admin path). The page
 * itself is built by its own pass, vite.admin.config.ts. Also answers
 * bayan.localhost the way vercel.json answers bayan.bustandeen.com.
 */
function adminPage(): Plugin {
  type Req = { url?: string; headers: Record<string, string | string[] | undefined> };
  type Res = { statusCode: number; setHeader(k: string, v: string): void; end(): void };
  const rewrite = (req: Req, res: Res, next: () => void) => {
    // bayan.localhost stands in for bayan.bustandeen.com (vercel.json): /home,
    // /guides/... come from dist/bayan/ (the folder form, as sirv wants it).
    const host = String(req.headers.host ?? '');
    if (host.startsWith('bayan.') && req.url) {
      const path = req.url.split('?')[0]!;
      if (path === '/' || path === '/bn' || path === '/bn/') {
        res.statusCode = 307;
        res.setHeader('Location', path === '/' ? '/home' : '/bn/home');
        res.end();
        return;
      }
      if (!path.startsWith('/assets/') && path !== '/favicon.svg') {
        req.url = `/bayan${path}${/\.[a-z0-9]+$/i.test(path) || path.endsWith('/') ? '' : '/'}`;
      }
      next();
      return;
    }
    if (req.url && /^\/admin(\/|\?|$)/.test(req.url)) req.url = '/admin.html';
    next();
  };
  return {
    name: 'bustandeen:admin-page',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

function appShellCopy(): Plugin {
  return {
    name: 'bustandeen:app-shell-copy',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset') return;
      this.emitFile({ type: 'asset', fileName: 'app-shell.html', source: index.source });
    },
  };
}

export default defineConfig({
  resolve: coreResolve,
  define: {
    __APP_VERSION__: JSON.stringify(rootPkg.version),
  },
  plugins: [
    react(),
    fontsourceUnicodeRanges(),
    appShellCopy(),
    // v4.10.0 — installable PWA: precached app shell + offline-tolerant
    // runtime caching. The API stays network-only (worship data must never be
    // stale-served); the free Quran text CDN and fonts cache aggressively.
    //
    // Switched generateSW → injectManifest (originally for push notification
    // handling, since removed — kept hand-written since src/sw.ts still needs
    // explicit control over cache names/expiration/SPA fallback). All the
    // caching behavior below is implemented directly in src/sw.ts instead of
    // this declarative `workbox` block; injectManifest only needs globPatterns
    // here, to build the precache manifest injected as self.__WB_MANIFEST.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      // The plugin's default auto-injected registration script is a bare
      // `navigator.serviceWorker.register('/sw.js')` on window load — it never
      // re-checks for updates afterwards. A tab left open for a long stretch
      // (the common desktop pattern) could go a long time without picking up
      // a new deploy. Registering manually via `virtual:pwa-register` in
      // main.tsx instead adds a periodic + on-visibility `registration.update()`
      // check, so `injectRegister: null` turns off the plugin's own script to
      // avoid registering twice.
      injectRegister: null,
      // og-image.jpg is only read by link previews, never by the app.
      includeAssets: ['favicon.svg', 'robots.txt'],
      injectManifest: {
        // No woff2: fonts are cached at runtime as pages use them (src/sw.ts).
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // Install-sheet screenshots are only read by the browser's install UI.
        // The rest are large chunks most people never open: the admin panel,
        // the spreadsheet export (xlsx) and the SEO city list. They are cached
        // the first time they load (the /assets/ route in src/sw.ts), so they
        // still work offline after one use. Keeps the first install small.
        globIgnores: [
          'screenshots/**',
          // The admin panel is its own site (vite.admin.config.ts, built after
          // this one): the app's worker never serves it.
          'admin.html',
          'assets/admin/**',
          // bayan.bustandeen.com (Help & Updates) is its own site too.
          'bayan/**',
          'assets/Admin*.js',
          'assets/xlsx-*.js',
          'assets/seo-cities-*.js',
        ],
      },
      manifest: {
        name: 'Bustandeen - Nourish Your Deen',
        short_name: 'Bustandeen',
        description:
          'Track your zikr, salat, fasting and Quran reading - with authentic references, streaks, prayer times and a private circle of friends. Free, private, ad-free.',
        // Match the app's real background (index.html's theme-color meta,
        // #1a1812). The old green/near-black values predated the current
        // design and flashed a mismatched colour on the install splash screen
        // and the standalone title bar.
        theme_color: '#1a1812',
        background_color: '#1a1812',
        display: 'standalone',
        // Audit T2.5 (PWA-01). A stable id keeps an installed app the same app
        // if start_url ever changes. No orientation lock: tablets and desktop
        // installs rotate freely.
        id: '/',
        start_url: '/',
        scope: '/',
        lang: 'en',
        dir: 'ltr',
        categories: ['lifestyle', 'productivity'],
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          // Full-bleed with the mark inside the 80% safe zone, so launchers can
          // crop to any shape (scripts/generate-brand-assets.mjs).
          {
            src: '/pwa-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        // Long-press on the home-screen icon.
        shortcuts: [
          {
            name: 'Log a prayer',
            short_name: 'Salat',
            url: '/salat',
            icons: [{ src: '/shortcut-96.png', sizes: '96x96', type: 'image/png' }],
          },
          {
            name: 'Zikr counter',
            short_name: 'Zikr',
            url: '/zikr',
            icons: [{ src: '/shortcut-96.png', sizes: '96x96', type: 'image/png' }],
          },
          {
            name: 'Prayer times',
            short_name: 'Times',
            url: '/prayer-times',
            icons: [{ src: '/shortcut-96.png', sizes: '96x96', type: 'image/png' }],
          },
          {
            name: 'Read Quran',
            short_name: 'Quran',
            url: '/quran',
            icons: [{ src: '/shortcut-96.png', sizes: '96x96', type: 'image/png' }],
          },
        ],
        // Shown on Android's richer install sheet. Regenerate with
        // scripts/capture-pwa-screenshots.mjs (demo data, no real account).
        screenshots: [
          {
            src: '/screenshots/salat-narrow.webp',
            sizes: '585x1266',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'Log your five daily prayers',
          },
          {
            src: '/screenshots/zikr-narrow.webp',
            sizes: '585x1266',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'A calm zikr counter',
          },
          {
            src: '/screenshots/prayer-times-narrow.webp',
            sizes: '585x1266',
            type: 'image/webp',
            form_factor: 'narrow',
            label: 'Prayer times for your city',
          },
          {
            src: '/screenshots/home-wide.webp',
            sizes: '1280x800',
            type: 'image/webp',
            form_factor: 'wide',
            label: 'Your day of worship at a glance',
          },
        ],
      },
    }),
    adminPage(),
  ],
  server: { port: 5173, fs: coreFs },
  build: {
    // scripts/prerender.mjs reads the manifest to find the static entry's file.
    manifest: true,
    rolldownOptions: {
      // Two entries (audit PERF-01): the app (index.html → src/main.tsx), and
      // src/static-entry.ts for the prerendered landing and SEO pages, which
      // must not load the app.
      input: {
        main: 'index.html',
        static: 'src/static-entry.ts',
      },
      output: {
        // Split the heaviest dependencies into their own long-cacheable chunks
        // so a small app change doesn't re-download all of them.
        // By module path, not package name: by name, `react/jsx-runtime` (a
        // CommonJS proxy) was not matched and ended up in the framer-motion
        // chunk, so every component, the SEO pages' too, needed it (audit
        // PERF-01).
        // Rolldown groups (Vite 8). Not the Rollup-style manualChunks: under
        // Rolldown a group also takes in its modules' dependencies, and Vite's
        // dynamic-import preload helper ended up in the router chunk, so the
        // static pages downloaded the router and React for it (PERF-01).
        codeSplitting: {
          includeDependenciesRecursively: true,
          groups: [
            // Vite's own helpers (dynamic-import preload, modulepreload polyfill).
            { name: 'vite-helpers', test: /^\0vite\//, priority: 40 },
            // The 300 KB city list (SEO prayer-times, Qibla and Ramadan pages).
            // Named so the SW precache can leave it out by a stable pattern.
            {
              name: 'seo-cities',
              test: /[\\/]src[\\/](data[\\/]seoCities\.generated\.json|seo[\\/]data[\\/]cities\.ts)$/,
              priority: 30,
            },
            // React changes far less often than our code: keeping it separate
            // means an app deploy doesn't invalidate it.
            {
              name: 'react-vendor',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 20,
            },
            // Apart from React so the SEO pages that render (seo/entry-client)
            // don't download the router too.
            { name: 'router', test: /[\\/]node_modules[\\/]react-router[\\/]/, priority: 20 },
            {
              name: 'firebase',
              test: /[\\/]node_modules[\\/](firebase|@firebase|idb)[\\/]/,
              priority: 20,
            },
            // No group for framer-motion: it would pull the lazily imported
            // animation features (src/motionFeatures.ts) back into it.
          ],
        },
      },
    },
    // The only chunk near this line is `xlsx`, which is behind a dynamic
    // import() and downloads solely when someone exports a spreadsheet — it
    // never touches first paint. Raised so the build log stays meaningful
    // instead of crying wolf on every deploy.
    chunkSizeWarningLimit: 600,
  },
});
