/** Live uptime page (Better Stack, on our own subdomain). It is an ordinary
 *  link: nothing loads from it until someone opens it. */
export const STATUS_URL = 'https://status.bustandeen.com';

/** Help & Updates (bayan.bustandeen.com): guides, what's new, how we calculate. */
export const HELP_URL = 'https://bayan.bustandeen.com/home';
export const HELP_URL_BN = 'https://bayan.bustandeen.com/bn/home';

/** Our other sites, and our page on Facebook. Ordinary links: nothing loads
 *  from them until someone opens one. */
export const PENCEKEEP_URL = 'https://pencekeep.bustandeen.com';
export const FOLDLINE_URL = 'https://foldline.bustandeen.com';
export const FACEBOOK_URL = 'https://www.facebook.com/people/Bustandeen/61595283584027/';

/** The production app and the admin panel's own site (v5.163.0, origin
 *  isolation: the panel's sign-in never shares storage with the app's). */
const MAIN_HOST = 'bustandeen.com';
const MAIN_ORIGIN = `https://${MAIN_HOST}`;
const ADMIN_ORIGIN = 'https://admin.bustandeen.com';

/** Where an /admin path opens from this host: the admin site in production,
 *  the same host elsewhere (previews and local dev serve admin.html at /admin). */
export function adminUrl(path: string, host = window.location.hostname): string {
  return host === MAIN_HOST || host === `www.${MAIN_HOST}` ? `${ADMIN_ORIGIN}${path}` : path;
}

/** The public site, seen from the admin panel. */
export function publicSiteUrl(host = window.location.hostname): string {
  return host.startsWith('admin.') ? `${MAIN_ORIGIN}/` : '/';
}
