import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CORE_VERSION } from '@bustandeen/core';
import { coreResolve } from '../coreAlias.js';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// packages/core is read as source by every build (coreAlias.ts).
describe('@bustandeen/core in the website', () => {
  it('is the source in this repository', () => {
    const pkg = JSON.parse(read('../../packages/core/package.json')) as { version: string };
    expect(CORE_VERSION).toBe(pkg.version);
  });

  it('shares one adhan with the SEO pages in every build', () => {
    expect(coreResolve.dedupe).toContain('adhan');
    for (const config of ['vite.config.ts', 'vite.admin.config.ts', 'vite.ssr.config.ts']) {
      expect(read(`../${config}`), config).toMatch(/resolve: coreResolve,/);
    }
    expect(read('../vitest.config.ts')).toMatch(/resolve: coreResolve,/);
  });
});
