import type { NextFunction, Request, Response } from 'express';
import { find } from '../services/adminFind.service.js';
import { adminSearch } from '../utils/adminSearch.js';

/** Shorter text matches nearly everything. */
const MIN = 2;

export const searchHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const text = adminSearch(req) ?? '';
    const { role, ansarDomain } = req.admin!;
    res.json({ ok: true, results: text.length < MIN ? [] : await find(text, role, ansarDomain) });
  } catch (err) {
    next(err);
  }
};
