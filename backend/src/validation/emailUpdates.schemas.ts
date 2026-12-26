import { z } from 'zod';

const token = z.string().min(1).max(600);

/** A mail app's one-click POST: the token is in the address, the body is ignored. */
export const oneClickSchema = z.object({ query: z.object({ token }) });

/** The /unsubscribe page. */
export const emailUpdatesSchema = z.object({ body: z.object({ token, on: z.boolean() }) });
