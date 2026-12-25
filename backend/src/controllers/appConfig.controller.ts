import { Request, Response } from 'express';
import { APP_CONFIG } from '../config/appConfig.js';

// Public and the same for everyone: no database, nothing about the caller is read.
// s-maxage lets Vercel's CDN answer most phones without starting the function.
export const getHandler = (_req: Request, res: Response): void => {
  res.set('Cache-Control', 'public, max-age=300, s-maxage=300');
  res.json({ ok: true, ...APP_CONFIG });
};
