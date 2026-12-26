import { z } from 'zod';

const title = z.string().trim().min(1).max(200);
const body = z.string().trim().min(1).max(2000);
const future = (what: string) =>
  z.coerce.date().refine((d) => d.getTime() > Date.now(), `The ${what} must be in the future`);

/** A page of the site or an https address: never http, script or "//other". */
const isLink = (s: string) => {
  if (/[\s\\]/.test(s)) return false;
  if (s.startsWith('/')) return !s.startsWith('//');
  return s.startsWith('https://') && URL.canParse(s);
};
const link = z
  .string()
  .trim()
  .max(500)
  .refine(isLink, 'The link must start with https:// or be a page of the site, like /calendar');

const text = {
  title,
  body,
  titleBn: title.nullish().transform((v) => v ?? null),
  bodyBn: body.nullish().transform((v) => v ?? null),
  link: link.nullish().transform((v) => v ?? null),
};
const bothBangla = (b: { titleBn: string | null; bodyBn: string | null }) =>
  !b.titleBn === !b.bodyBn;
const BOTH = { message: 'Write both the Bangla title and the Bangla details, or neither' };
const inOrder = (b: { startsAt: Date | null; expiresAt: Date | null }) =>
  !b.startsAt || !b.expiresAt || b.startsAt < b.expiresAt;
const ORDER = { message: 'The end must be after the start', path: ['expiresAt'] };

export const createAnnouncementSchema = z.object({
  body: z
    .object({
      ...text,
      country: z
        .string()
        .regex(/^[A-Z]{2}$/)
        .nullish()
        .transform((v) => v ?? null),
      startsAt: future('start')
        .nullish()
        .transform((v) => v ?? null),
      expiresAt: future('end')
        .nullish()
        .transform((v) => v ?? null),
    })
    .refine(bothBangla, BOTH)
    .refine(inOrder, ORDER),
});

/** Everything is sent again; null means the banner has none. A start that has
 *  passed is ignored (announcement.service.ts). The country stays. */
export const updateAnnouncementSchema = z.object({
  params: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }),
  body: z
    .object({
      ...text,
      startsAt: z.coerce
        .date()
        .nullish()
        .transform((v) => v ?? null),
      expiresAt: z.union([z.null(), future('end')]),
    })
    .refine(bothBangla, BOTH)
    .refine(inOrder, ORDER),
});
