import type { NextFunction, Request, Response } from 'express';
import {
  exportAuditLog,
  exportDonations,
  exportExpenses,
  type CsvExport,
} from '../services/adminExport.service.js';
import { adminSearch } from '../utils/adminSearch.js';
import { audit } from '../utils/audit.js';
import { auditFilter } from './adminAudit.controller.js';

/** Recorded before it is sent. In JSON, so a refusal reads like any other. */
const answer = async (
  req: Request,
  res: Response,
  action: string,
  targetType: string,
  { csv, rows, cut }: CsvExport,
  filters: Record<string, unknown> = {}
): Promise<void> => {
  await audit(req, action, targetType, 'export', { rows, ...filters });
  res.json({ ok: true, csv, rows, cut });
};

export const donationsHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status } = req.body as { status?: 'pending' | 'verified' | 'rejected' };
    const search = adminSearch(req);
    const made = await exportDonations({ status, search });
    // That it was searched, not what for: that is often a name or a number.
    await answer(req, res, 'donation.export', 'Donation', made, {
      ...(status && { status }),
      ...(search && { searched: true }),
    });
  } catch (err) {
    next(err);
  }
};

export const expensesHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await answer(req, res, 'expense.export', 'SadaqahExpense', await exportExpenses());
  } catch (err) {
    next(err);
  }
};

export const auditLogHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const made = await exportAuditLog(auditFilter(req, req.body as Record<string, unknown>));
    await answer(req, res, 'account.exportAuditLog', 'AdminAuditLog', made);
  } catch (err) {
    next(err);
  }
};
