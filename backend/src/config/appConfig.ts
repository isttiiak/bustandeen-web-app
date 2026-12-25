// What the native app's update check reads (GET /api/app/config). Changing a value here is a
// reviewed PR, live once deployed; answers are cached for about 5 minutes.
//
// Installed apps read this exact shape for years: only ADD fields, never rename or remove one.

interface PlatformConfig {
  /** Below this build the app asks for an update before it can be used. Raise it only for a
   *  security, data or fiqh reason, once the new build has been in the store for a while. */
  minBuild: number;
  /** The newest build in the store. Below it the app shows a hint that can be dismissed. */
  latestBuild: number;
  /** For showing only. Compare build numbers: the store guarantees that they only go up. */
  latestVersion: string;
  /** true = the app is read-only and shows `message`. */
  maintenance: boolean;
  message: { en: string; bn: string };
  storeUrl: string;
}

/** An `ios` key joins when there is an iOS app. */
export const APP_CONFIG: { android: PlatformConfig } = {
  android: {
    minBuild: 1,
    latestBuild: 1,
    latestVersion: '1.0.0',
    maintenance: false,
    message: { en: '', bn: '' },
    storeUrl: 'https://play.google.com/store/apps/details?id=com.bustandeen.app',
  },
};
