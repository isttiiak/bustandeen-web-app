import { Request, Response, NextFunction } from 'express';
import * as feedbackService from '../services/feedback.service.js';
import { FeedbackStatus } from '../models/FeedbackMessage.js';
import { audit } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

const paramString = (v: string | string[] | undefined): string =>
  (Array.isArray(v) ? v[0] : v) ?? '';

export const listHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const status = req.query.status as FeedbackStatus | undefined;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const sort = req.query.sort === 'oldest' ? 'oldest' : 'newest';
    const result = await feedbackService.listFeedback(status, page, limit, sort);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};

export const replyHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { body } = req.body as { body: string };
    const id = paramString(req.params.id);
    const message = await feedbackService.replyToFeedback(id, body, req.admin!.email);
    await audit(req, 'feedback.reply', 'FeedbackMessage', id);
    res.json({ ok: true, message });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const markRepliedExternalHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = paramString(req.params.id);
    const message = await feedbackService.markRepliedExternally(id, req.admin!.email);
    await audit(req, 'feedback.markRepliedExternal', 'FeedbackMessage', id);
    res.json({ ok: true, message });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const archiveHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = paramString(req.params.id);
    const message = await feedbackService.archiveFeedback(id);
    await audit(req, 'feedback.archive', 'FeedbackMessage', id);
    res.json({ ok: true, message });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const deleteHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = paramString(req.params.id);
    await feedbackService.deleteFeedback(id);
    await audit(req, 'feedback.delete', 'FeedbackMessage', id);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
