/** Which banner this visitor sees, and what they did with each (audit N8). */

export interface Banner {
  id: string;
  title: string;
  body: string;
  titleBn?: string | null;
  bodyBn?: string | null;
  link?: string | null;
  /** ISO code; none is everyone. */
  country?: string | null;
}

/** Matched here, on the device: the visitor's country is never sent. The list
 *  has the last started first. */
export const bannerFor = (banners: readonly Banner[], country: string | null): Banner | null =>
  banners.find((b) => !b.country || b.country === country) ?? null;

export const bannerText = ({ title, body, titleBn, bodyBn }: Banner, language: string) =>
  language === 'bn' && titleBn && bodyBn ? { title: titleBn, body: bodyBn } : { title, body };

/** On the site itself, or elsewhere: elsewhere opens in a new tab. */
export const isSitePath = (link: string) => link.startsWith('/') && !link.startsWith('//');

const STATE_KEY = 'bustandeen_announcement_state';
/** Two banners can take turns (one for a country, one for everyone). */
const REMEMBERED = 10;

export interface BannerState {
  id: string;
  /** Times the banner was crossed since it last (re)appeared for a full cycle. */
  count: number;
  /** Epoch ms until which it stays hidden after the third crossing. */
  hiddenUntil: number;
  /** "Close permanently" was chosen for this announcement. */
  permanent: boolean;
}

/** Per-viewer convenience only, never shared state and never read by the server. */
function readAll(): Partial<BannerState>[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STATE_KEY) ?? '[]');
    // One banner was remembered, not a list, before v5.221.0.
    const list: unknown[] = Array.isArray(parsed) ? parsed : [parsed];
    return list.filter((s) => !!s && typeof s === 'object');
  } catch {
    return [];
  }
}

export function readBannerState(id: string): BannerState {
  const known = readAll().find((s) => s.id === id);
  return {
    id,
    count: Number(known?.count) || 0,
    hiddenUntil: Number(known?.hiddenUntil) || 0,
    permanent: known?.permanent === true,
  };
}

export function writeBannerState(state: BannerState): void {
  try {
    const others = readAll().filter((s) => s.id !== state.id);
    localStorage.setItem(STATE_KEY, JSON.stringify([state, ...others].slice(0, REMEMBERED)));
  } catch {
    // ignore: private mode / blocked storage, it just won't persist
  }
}
