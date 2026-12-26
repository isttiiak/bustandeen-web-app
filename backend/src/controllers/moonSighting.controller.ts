import { Request, Response, NextFunction } from 'express';
import * as moonSightingService from '../services/moonSighting.service.js';
import { audit } from '../utils/audit.js';
import { requestMoonRebuild } from '../services/cron.service.js';

// Public: devices apply the record for their own country on-device; nothing
// about the visitor is sent or needed.
export const listPublicHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const records = await moonSightingService.listActive();
    // Under 5 minutes: how often an open page asks while Eid is awaited.
    res.set('Cache-Control', 'public, max-age=240');
    res.json({ ok: true, records });
  } catch (err) {
    next(err);
  }
};

export const listAdminHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const records = await moonSightingService.listAll();
    res.json({ ok: true, records });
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
    const { replaces, ...body } = req.body as moonSightingService.NewMoonSighting & {
      replaces?: string;
    };
    const record = await moonSightingService.create(body, req.admin!.email, replaces);
    const action = replaces ? 'moonSighting.replace' : 'moonSighting.create';
    await audit(req, action, 'MoonSighting', String(record._id), {
      country: record.country,
      hijriYear: record.hijriYear,
      hijriMonth: record.hijriMonth,
      startDate: record.startDate,
    });
    // R11a: the prerendered calendars follow within minutes.
    const rebuild = await requestMoonRebuild();
    res.status(201).json({ ok: true, record, rebuild });
  } catch (err) {
    next(err);
  }
};

export const deactivateHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = String(req.params['id']);
    const record = await moonSightingService.deactivate(id, req.admin!.email);
    if (!record) {
      res.status(404).json({ ok: false, error: 'No active record with this id.' });
      return;
    }
    await audit(req, 'moonSighting.deactivate', 'MoonSighting', id, {
      country: record.country,
      hijriYear: record.hijriYear,
      hijriMonth: record.hijriMonth,
      startDate: record.startDate,
    });
    const rebuild = await requestMoonRebuild();
    res.json({ ok: true, record, rebuild });
  } catch (err) {
    next(err);
  }
};
