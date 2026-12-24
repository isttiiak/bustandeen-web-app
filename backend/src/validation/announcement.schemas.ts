import { z } from 'zod';

const title = z.string().trim().min(1).max(200);
const body = z.string().trim().min(1).max(2000);
const end = z.coerce
  .date()
  .refine((d) => d.getTime() > Date.now(), 'The end must be in the future');

export const createAnnouncementSchema = z.object({
  body: z.object({ title, body, expiresAt: end.optional() }),
});

/** Everything is sent again; null means the banner has no end. */
export const updateAnnouncementSchema = z.object({
  params: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }),
  body: z.object({ title, body, expiresAt: z.union([z.null(), end]) }),
});
