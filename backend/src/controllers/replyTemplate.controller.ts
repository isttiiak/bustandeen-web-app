import type { Request, Response, NextFunction } from 'express';
import * as replyTemplateService from '../services/replyTemplate.service.js';
import { audit } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

type Input = replyTemplateService.ReplyTemplateInput;

export const listHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, templates: await replyTemplateService.listTemplates() });
  } catch (err) {
    next(err);
  }
};

export const createHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const template = await replyTemplateService.createTemplate(req.body as Input, req.admin!.email);
    await audit(req, 'replyTemplate.create', 'ReplyTemplate', String(template._id), {
      title: template.title,
    });
    res.status(201).json({ ok: true, template });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const updateHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params.id);
    const template = await replyTemplateService.updateTemplate(
      id,
      req.body as Input,
      req.admin!.email
    );
    await audit(req, 'replyTemplate.update', 'ReplyTemplate', id, { title: template.title });
    res.json({ ok: true, template });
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
    const id = String(req.params.id);
    const title = await replyTemplateService.deleteTemplate(id);
    await audit(req, 'replyTemplate.delete', 'ReplyTemplate', id, { title });
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
