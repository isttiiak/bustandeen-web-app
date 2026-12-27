import i18n from '../i18n.js';

/**
 * Locale-aware date formatting so month/weekday names AND numerals follow the
 * app's selected language (বাংলা digits ০১২৩... in Bengali mode). Use in
 * place of `date.toLocaleDateString('en-US', ...)`.
 */
const INTL_LOCALE: Record<string, string> = {
  en: 'en-US',
  bn: 'bn',
};

export function formatLocaleDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  const lang = (i18n.language || 'en').split('-')[0]!;
  return date.toLocaleDateString(INTL_LOCALE[lang] ?? 'en-US', options);
}

export function formatLocaleTime(date: Date, options: Intl.DateTimeFormatOptions): string {
  const lang = (i18n.language || 'en').split('-')[0]!;
  return date.toLocaleTimeString(INTL_LOCALE[lang] ?? 'en-US', options);
}

/** Locale-aware number formatting — বাংলা digits (০১২৩...) in Bengali mode.
 * Pass { useGrouping: false } for years (1448, not 1,448). */
export function formatLocaleNumber(n: number, options?: Intl.NumberFormatOptions): string {
  const lang = (i18n.language || 'en').split('-')[0]!;
  return n.toLocaleString(INTL_LOCALE[lang] ?? 'en-US', options);
}

/** A length of time in the app's language: "1h 5m", "১ ঘণ্টা ৫ মিনিট". */
export function formatDuration(ms: number, withSeconds = false): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const bn = (i18n.language || 'en').startsWith('bn');
  const part = (n: number, en: string, bangla: string) =>
    bn ? `${formatLocaleNumber(n)} ${bangla}` : `${n}${en}`;
  const parts = [part(m, 'm', 'মিনিট')];
  if (h > 0) parts.unshift(part(h, 'h', 'ঘণ্টা'));
  if (withSeconds) parts.push(part(total % 60, 's', 'সেকেন্ড'));
  return parts.join(' ');
}

/** An hour of the day (0-23): "3PM", "বিকেল ৩টা". `short` drops the last word. */
export function formatHourOfDay(hour: number, short = false): string {
  const twelve = hour % 12 === 0 ? 12 : hour % 12;
  if (!(i18n.language || 'en').startsWith('bn')) return `${twelve}${hour < 12 ? 'AM' : 'PM'}`;
  const part =
    hour < 4 || hour >= 20
      ? 'রাত'
      : hour < 6
        ? 'ভোর'
        : hour < 12
          ? 'সকাল'
          : hour < 15
            ? 'দুপুর'
            : hour < 18
              ? 'বিকেল'
              : 'সন্ধ্যা';
  return `${part} ${formatLocaleNumber(twelve)}${short ? '' : 'টা'}`;
}

/** A YYYY-MM-DD day as "14 Dec", or "14 Dec 2026", day first in every language. */
export function formatDayMonth(day: string, withYear = false): string {
  const d = new Date(`${day}T12:00:00`);
  const parts = [
    formatLocaleNumber(d.getDate()),
    formatLocaleDate(d, { month: 'short' }),
    ...(withYear ? [formatLocaleNumber(d.getFullYear(), { useGrouping: false })] : []),
  ];
  return parts.join(' ');
}

/** A YYYY-MM-DD day as "8 Oct 2026" in the app language (U7 fresh-start labels). */
export function formatDayLabel(day: string): string {
  return formatLocaleDate(new Date(`${day}T12:00:00`), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
