import { Request, Response, NextFunction } from 'express';
import * as announcementService from '../services/announcement.service.js';

export const getActiveHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const live = await announcementService.getLiveAnnouncements();
    const forAll = live.find((a) => !a.country);
    res.json({
      ok: true,
      // The last started first. The device picks: its country is never sent.
      announcements: live.map((a) => ({
        id: a._id,
        title: a.title,
        body: a.body,
        titleBn: a.titleBn ?? null,
        bodyBn: a.bodyBn ?? null,
        link: a.link ?? null,
        country: a.country ?? null,
      })),
      // For pages opened before v5.221.0.
      announcement: forAll ? { id: forAll._id, title: forAll.title, body: forAll.body } : null,
    });
  } catch (err) {
    next(err);
  }
};
