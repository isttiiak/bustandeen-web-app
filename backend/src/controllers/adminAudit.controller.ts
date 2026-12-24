import { Request, Response, NextFunction } from 'express';
import * as adminAuditService from '../services/adminAudit.service.js';
import { adminSearch, queryDate, queryText } from '../utils/adminSearch.js';

export const listHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const area = adminAuditService.isAuditArea(req.query.area) ? req.query.area : undefined;
    const result = await adminAuditService.listAuditLog(
      {
        actorEmail: adminSearch(req),
        area,
        action: queryText(req.query.action, 60),
        from: queryDate(req.query.from),
        before: queryDate(req.query.before),
      },
      page,
      limit
    );
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};
