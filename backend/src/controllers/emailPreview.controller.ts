import type { Request, Response, NextFunction } from 'express';
import * as emailPreviewService from '../services/emailPreview.service.js';
import { audit } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

interface PreviewBody {
  kind: emailPreviewService.PreviewKind;
  subject: string;
  body: string;
}

/** Each email is previewed by whoever may send it: an Ansar only updates. */
export const requireSenderOfKind = (req: Request, res: Response, next: NextFunction): void => {
  if ((req.body as PreviewBody).kind === 'update' || req.admin?.role === 'servant') return next();
  res.status(403).json({ ok: false, error: 'servant_only' });
};

export const previewHandler = (req: Request, res: Response): void => {
  const { kind, body } = req.body as PreviewBody;
  res.json({ ok: true, ...emailPreviewService.previewEmail(kind, body), to: req.admin!.email });
};

/** Only ever to the admin who asks: the address is not part of the request. */
export const testHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { kind, subject, body } = req.body as PreviewBody;
    const to = req.admin!.email;
    await emailPreviewService.sendTestEmail(kind, subject, body, to);
    await audit(req, 'email.test', 'Email', 'self', { subject });
    res.json({ ok: true, to });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
