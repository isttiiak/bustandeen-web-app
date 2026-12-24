import type { NextFunction, Response } from 'express';

/** An error with a message the admin may read, and the status to answer with. */
export const httpError = (status: number, message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status });

/**
 * Answers an admin request whose service refused it. Any 4xx, 502 (an email
 * that did not go out) and 503 (not set up on this server) is passed on with
 * its message. Everything else is a crash: the global handler logs it and
 * hides the details.
 */
export const handleServiceError = (err: unknown, res: Response, next: NextFunction): void => {
  const status = (err as { status?: unknown } | null)?.status;
  if (
    typeof status === 'number' &&
    ((status >= 400 && status < 500) || status === 502 || status === 503)
  ) {
    res.status(status).json({ ok: false, error: (err as Error).message });
    return;
  }
  next(err);
};
