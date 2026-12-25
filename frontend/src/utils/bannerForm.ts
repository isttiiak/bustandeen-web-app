import type { AdminAnnouncement, BannerInput } from '../hooks/useAdminAnnouncements.js';

/** The banner as it is being written. Dates are the browser's local date and time. */
export interface BannerForm {
  title: string;
  body: string;
  titleBn: string;
  bodyBn: string;
  link: string;
  /** Empty: everyone. */
  country: string;
  /** Empty: now. */
  starts: string;
  /** Empty: no end. */
  ends: string;
}

export const EMPTY_BANNER: BannerForm = {
  title: '',
  body: '',
  titleBn: '',
  bodyBn: '',
  link: '',
  country: '',
  starts: '',
  ends: '',
};

/** A saved date as the browser's date and time field wants it. */
const localInput = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const at = new Date(iso);
  return new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const passed = (iso: string | null | undefined) => !!iso && new Date(iso).getTime() <= Date.now();

export const formOf = (a: AdminAnnouncement): BannerForm => ({
  title: a.title,
  body: a.body,
  titleBn: a.titleBn ?? '',
  bodyBn: a.bodyBn ?? '',
  link: a.link ?? '',
  country: a.country ?? '',
  starts: localInput(a.startsAt),
  ends: localInput(a.expiresAt),
});

const startOf = (a: AdminAnnouncement) => new Date(a.startsAt ?? a.createdAt).getTime();

/**
 * live: visitors see it. waiting: its start is still to come. Else it is over:
 * switched off, ended, or another one for the same people started after it
 * (as the server decides, announcement.service.ts).
 */
export function bannerStatus(
  a: AdminAnnouncement,
  all: readonly AdminAnnouncement[]
): 'live' | 'waiting' | 'over' {
  if (!a.active) return 'over';
  if (startOf(a) > Date.now()) return 'waiting';
  if (passed(a.expiresAt)) return 'over';
  const replaced = all.some(
    (b) =>
      b._id !== a._id &&
      b.active &&
      (b.country ?? null) === (a.country ?? null) &&
      startOf(b) <= Date.now() &&
      (startOf(b) > startOf(a) || (startOf(b) === startOf(a) && b._id > a._id))
  );
  return replaced ? 'over' : 'live';
}

export type BannerErrors = Partial<Record<keyof BannerForm, string>>;

/** What to correct before it can be published, by field. `started`: a live
 *  banner is corrected, so its start is not looked at. */
export function bannerErrors(form: BannerForm, started: boolean): BannerErrors {
  const errors: BannerErrors = {};
  const link = form.link.trim();
  if (!!form.titleBn.trim() !== !!form.bodyBn.trim()) {
    errors[form.titleBn.trim() ? 'bodyBn' : 'titleBn'] =
      'Write both the Bangla title and the Bangla details, or neither.';
  }
  if (link && !/^(\/(?!\/)|https:\/\/[^/])[^\s\\]*$/.test(link)) {
    errors.link = 'Start with https:// or with / for a page of the site, like /calendar.';
  }
  if (!started && form.starts && passed(form.starts)) {
    errors.starts = 'The start must be in the future. Leave it empty to start now.';
  }
  if (form.ends && passed(form.ends)) errors.ends = 'The end must be in the future.';
  else if (!started && form.starts && form.ends && form.ends <= form.starts) {
    errors.ends = 'The end must be after the start.';
  }
  return errors;
}

export const inputOf = (form: BannerForm): BannerInput => {
  const iso = (local: string) => (local ? new Date(local).toISOString() : null);
  return {
    title: form.title.trim(),
    body: form.body.trim(),
    titleBn: form.titleBn.trim() || null,
    bodyBn: form.bodyBn.trim() || null,
    link: form.link.trim() || null,
    startsAt: iso(form.starts),
    expiresAt: iso(form.ends),
  };
};
