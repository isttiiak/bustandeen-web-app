import { Request, Response, NextFunction } from 'express';
import * as announcementService from '../services/announcement.service.js';
import type { NewBanner } from '../services/announcement.service.js';
import { audit } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

const paramString = (v: string | string[] | undefined): string =>
  (Array.isArray(v) ? v[0] : v) ?? '';

export const listHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const announcements = await announcementService.listAnnouncements();
    res.json({ ok: true, announcements });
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
    const announcement = await announcementService.createAnnouncement(
      req.body as NewBanner,
      req.admin!.email
    );
    await audit(req, 'announcement.create', 'Announcement', String(announcement._id), {
      title: announcement.title,
    });
    res.status(201).json({ ok: true, announcement });
  } catch (err) {
    next(err);
  }
};

export const updateHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = paramString(req.params.id);
    const announcement = await announcementService.updateAnnouncement(
      id,
      req.body as Omit<NewBanner, 'country'>
    );
    await audit(req, 'announcement.update', 'Announcement', id, {
      title: announcement.title,
    });
    res.json({ ok: true, announcement });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const deactivateHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = paramString(req.params.id);
    const announcement = await announcementService.deactivateAnnouncement(id);
    await audit(req, 'announcement.deactivate', 'Announcement', id);
    res.json({ ok: true, announcement });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
