import { Request, Response, NextFunction } from 'express';
import * as adminAuditService from '../services/adminAudit.service.js';
import { adminSearch, queryDate, queryText } from '../utils/adminSearch.js';

/** The filters of the page, from its address or an export's body. */
export const auditFilter = (
  req: Request,
  from: Record<string, unknown>
): adminAuditService.AuditLogFilter => ({
  actorEmail: adminSearch(req),
  area: adminAuditService.isAuditArea(from.area) ? from.area : undefined,
  action: queryText(from.action, 60),
  from: queryDate(from.from),
  before: queryDate(from.before),
});

export const listHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const result = await adminAuditService.listAuditLog(auditFilter(req, req.query), page, limit);
    res.json({ ok: true, ...result });
  } catch (err) {
    next(err);
  }
};
