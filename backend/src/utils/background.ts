/** Where Vercel keeps the running request's tools. This is all that waitUntil
 *  of `@vercel/functions` does; the package itself would bring a dozen others
 *  into production, one with a critical advisory (cross-spawn, 2026-12-25). */
const VERCEL_CONTEXT = Symbol.for('@vercel/request-context');
interface VercelContext {
  get?: () => { waitUntil?: (work: Promise<unknown>) => void } | undefined;
}

/**
 * Lets work go on after the answer was sent. Vercel keeps the function alive
 * for it, up to its maxDuration; elsewhere the process simply goes on. Nobody
 * waits for the result, so a failure is logged here.
 */
export const inBackground = (what: string, work: Promise<unknown>): void => {
  const safe = work.catch((err: unknown) => console.error(`${what} stopped:`, err));
  const vercel = Reflect.get(globalThis, VERCEL_CONTEXT) as VercelContext | undefined;
  const context = vercel?.get?.();
  if (context?.waitUntil) context.waitUntil(safe);
  // Without it the work may freeze; the open page and the daily job finish it.
  else if (process.env.VERCEL) console.error(`${what}: waitUntil is missing`);
};
