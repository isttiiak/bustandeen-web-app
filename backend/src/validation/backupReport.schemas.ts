import { z } from 'zod';

const size = z.number().int().nonnegative().optional();

export const backupReportSchema = z.object({
  body: z.object({ ok: z.boolean(), bytes: size, documents: size, repoBytes: size }).strict(),
});
