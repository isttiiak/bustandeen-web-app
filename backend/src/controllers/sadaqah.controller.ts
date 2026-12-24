import { Request, Response, NextFunction } from 'express';
import { signedInUid } from '../middleware/auth.js';
import * as sadaqahService from '../services/sadaqah.service.js';

export const submitHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Guests can donate, so there is no requireAuth here. The account is looked at
    // only when the donor asked to keep a history. An expired sign-in must not lose
    // a donation already paid for: it is saved unlinked, and the answer says so.
    const { saveToHistory, ...input } = req.body as sadaqahService.SubmitDonationInput & {
      saveToHistory: boolean;
    };
    const userId = saveToHistory ? await signedInUid(req) : null;
    const donation = await sadaqahService.submitDonation(input, req.ip ?? 'unknown', userId);
    res.json({
      ok: true,
      id: donation._id,
      status: donation.status,
      savedToHistory: userId !== null,
    });
  } catch (err) {
    // The only unique index on this collection is the partial one on
    // transactionId, so any E11000 here means that — worth a message more
    // specific than the global handler's generic "Duplicate entry".
    if ((err as { code?: number }).code === 11000) {
      res.status(409).json({ ok: false, error: 'This transaction ID has already been submitted.' });
      return;
    }
    next(err);
  }
};

const ownDonationError = (err: unknown, res: Response, next: NextFunction): void => {
  const status = (err as { status?: number }).status;
  if (status === 404 || status === 409) {
    res.status(status).json({ ok: false, error: (err as Error).message });
    return;
  }
  next(err);
};

export const listMineHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, ...(await sadaqahService.listOwnDonations(req.user.uid)) });
  } catch (err) {
    next(err);
  }
};

export const myReceiptHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { pdf, filename } = await sadaqahService.getOwnReceipt(
      req.user.uid,
      String(req.params.id)
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(Buffer.from(pdf));
  } catch (err) {
    ownDonationError(err, res, next);
  }
};

export const removeMineHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await sadaqahService.removeFromHistory(req.user.uid, String(req.params.id));
    res.json({ ok: true });
  } catch (err) {
    ownDonationError(err, res, next);
  }
};

export const verifyReceiptHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id ?? '');
    const sig = typeof req.query.s === 'string' ? req.query.s : '';
    res.json({ ok: true, ...(await sadaqahService.checkReceipt(id, sig)) });
  } catch (err) {
    next(err);
  }
};

export const getStatsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const stats = await sadaqahService.getPublicStats();
    res.json({ ok: true, ...stats });
  } catch (err) {
    next(err);
  }
};

/**
 * The bKash/Nagad numbers are backend-only env vars (never hardcoded, never
 * VITE_-prefixed) so they can be changed without a frontend rebuild+deploy —
 * this just hands them to the donate page to render.
 */
export const getConfigHandler = (_req: Request, res: Response): void => {
  res.json({
    ok: true,
    bkashNumber: process.env.SADAQAH_BKASH_NUMBER ?? null,
    nagadNumber: process.env.SADAQAH_NAGAD_NUMBER ?? null,
    nagadEnabled: false,
  });
};
