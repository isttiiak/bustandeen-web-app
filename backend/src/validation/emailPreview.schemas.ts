import { z } from 'zod';

export const emailPreviewSchema = z.object({
  body: z.object({
    kind: z.enum(['update', 'reengagement', 'founder']),
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(10000),
  }),
});
