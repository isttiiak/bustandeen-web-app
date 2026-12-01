// The public API. Anything not exported here is internal and may change without notice.
export { configureCore } from './env.js';
export type { CoreEnv, KeyValueStore, ZoneLookup } from './env.js';
export { calcQiblaBearing } from './qibla.js';

/** Core's own version (package.json), not the website's. */
export const CORE_VERSION = '0.2.0';
