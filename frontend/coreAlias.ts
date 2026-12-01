import { fileURLToPath } from 'node:url';
import type { UserConfig } from 'vite';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * How every build and the tests read packages/core: its source, not an installed package, so
 * Vercel installs and builds nothing for it. `dedupe` makes core use this folder's `adhan`
 * (the SEO pages import it too), even where packages/core has its own copy for its tests.
 */
export const coreResolve = {
  alias: { '@bustandeen/core': here('../packages/core/src/index.ts') },
  dedupe: ['adhan'],
} satisfies UserConfig['resolve'];

/** The dev server may read this folder and core's source, nothing else in the repo. */
export const coreFs = { allow: [here('.'), here('../packages/core/src')] };
