import { z } from 'zod';

const id = z.string().regex(/^[a-f0-9]{24}$/);
const text = z.string().trim().max(4000).default('');
const body = z
  .object({ title: z.string().trim().min(1).max(100), en: text, bn: text })
  .refine((t) => t.en || t.bn, { message: 'Write the reply in English or Bangla', path: ['en'] });

export const createReplyTemplateSchema = z.object({ body });
export const updateReplyTemplateSchema = z.object({ params: z.object({ id }), body });
export const replyTemplateIdSchema = z.object({ params: z.object({ id }) });
