// What core needs from its host. Core itself touches no browser, no React and no phone API: the website binds
// localStorage and i18next here, the native app binds its own storage and i18n (docs 08 section 3 of the app).

/** Synchronous text storage. Keys keep their web names (`bustandeen_*`). */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The IANA zone of a place, worked out on the device. The location never leaves it. */
export type ZoneLookup = (latitude: number, longitude: number) => string;

export interface CoreEnv {
  kv: KeyValueStore;
  /** Translates a key; `defaultValue` is the English text. */
  t: (key: string, defaultValue: string, options?: Record<string, unknown>) => string;
  /** The app's language, e.g. `en` or `bn`. */
  language: () => string;
  now: () => Date;
  /** Loads the zone map. The host decides how (the website keeps it in its own lazy chunk). */
  loadZoneLookup: () => Promise<ZoneLookup>;
}

let current: CoreEnv | null = null;

/** Called once by the host before any core function that needs the environment. */
export function configureCore(env: CoreEnv): void {
  current = env;
}

/** The host's environment. Throws when there is none: a silent default could give a wrong prayer day. */
export function coreEnv(): CoreEnv {
  if (!current) throw new Error('@bustandeen/core is used before configureCore()');
  return current;
}

/** Test hook: back to the unconfigured state. */
export function resetCoreForTests(): void {
  current = null;
}
