import { Request, Response, NextFunction } from 'express';
import { setEmailUpdatesByToken } from '../services/emailUpdates.service.js';
import { handleServiceError } from '../utils/httpError.js';

export const oneClickHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await setEmailUpdatesByToken(String(req.query['token']), false);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const pageHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { token, on } = req.body as { token: string; on: boolean };
    await setEmailUpdatesByToken(token, on);
    res.json({ ok: true, on });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
