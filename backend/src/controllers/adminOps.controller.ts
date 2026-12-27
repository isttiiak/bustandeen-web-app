import { Request, Response, NextFunction } from 'express';
import * as adminOpsService from '../services/adminOps.service.js';
import * as cspReportService from '../services/cspReport.service.js';
import { getServerErrorReport } from '../services/serverError.service.js';
import * as clientErrorService from '../services/clientError.service.js';

export const healthHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const health = await adminOpsService.getOpsHealth();
    res.json({ ok: true, ...health });
  } catch (err) {
    next(err);
  }
};

export const rateLimitHitsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const hits = await adminOpsService.getRateLimitSummary();
    res.json({ ok: true, hits });
  } catch (err) {
    next(err);
  }
};

export const storageHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const storage = await adminOpsService.getStorageUsage();
    res.json({ ok: true, ...storage });
  } catch (err) {
    next(err);
  }
};

export const cspViolationsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const report = await cspReportService.getViolationReport();
    res.json({ ok: true, ...report });
  } catch (err) {
    next(err);
  }
};

/** App errors from visitors' browsers, last 7 UTC days (scrubbed counts). */
export const clientErrorsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, ...(await clientErrorService.getClientErrorReport()) });
  } catch (err) {
    next(err);
  }
};

/** Failed and slow answers of the server, last 7 UTC days (scrubbed counts). */
export const serverErrorsHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, ...(await getServerErrorReport()) });
  } catch (err) {
    next(err);
  }
};
