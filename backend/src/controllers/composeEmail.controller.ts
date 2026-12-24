import { Request, Response, NextFunction } from 'express';
import * as composeEmailService from '../services/composeEmail.service.js';
import { audit } from '../utils/audit.js';
import { maskEmail } from '../utils/maskEmail.js';
import { handleServiceError } from '../utils/httpError.js';

export const sendHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { feedbackId, to, subject, body } = req.body as {
      feedbackId?: string;
      to?: string;
      subject?: string;
      body: string;
    };
    const result = await composeEmailService.sendComposedEmail(
      { feedbackId, to, subject, body },
      req.admin!.email
    );
    await audit(
      req,
      feedbackId ? 'email.compose.reply' : 'email.compose.send',
      feedbackId ? 'FeedbackMessage' : 'Email',
      feedbackId ?? maskEmail(result.to),
      { subject: result.subject }
    );
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
