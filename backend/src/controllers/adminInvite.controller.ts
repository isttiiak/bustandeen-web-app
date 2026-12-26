import { Request, Response, NextFunction } from 'express';
import type { AnsarDomain } from '../models/AdminAccount.js';
import { logAdminAction } from '../services/adminAudit.service.js';
import * as adminInviteService from '../services/adminInvite.service.js';
import { audit } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

export const listHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, invites: await adminInviteService.listInvites() });
  } catch (err) {
    next(err);
  }
};

export const inviteHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, displayName, ansarDomain } = req.body as {
      email: string;
      displayName?: string;
      ansarDomain: AnsarDomain;
    };
    const { invite, link } = await adminInviteService.inviteAnsar({
      email,
      displayName,
      ansarDomain,
      createdBy: req.admin!.email,
    });
    await audit(req, 'account.invite', 'AdminInvite', invite.id, {
      email: invite.email,
      ansarDomain: invite.ansarDomain,
      ...(link ? { emailFailed: true } : {}),
    });
    res.status(201).json({ ok: true, invite, link });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const cancelHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const invite = await adminInviteService.cancelInvite(req.params.id as string);
    await audit(req, 'account.inviteCancel', 'AdminInvite', invite._id, { email: invite.email });
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** Public: the token in the emailed link is what opens it. */
export const openHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { token } = req.body as { token: string };
    res.json({ ok: true, invite: await adminInviteService.openInvite(token) });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const acceptHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { token, displayName, password } = req.body as {
      token: string;
      displayName: string;
      password?: string;
    };
    const { account, link } = await adminInviteService.acceptInvite(token, {
      displayName,
      password,
    });
    await logAdminAction({
      actorEmail: account.email,
      actorUid: account.firebaseUid,
      actorRole: account.role,
      action: 'account.inviteAccepted',
      targetType: 'AdminAccount',
      targetId: String(account._id),
      metadata: { ansarDomain: account.ansarDomain, invitedBy: account.createdBy, firebase: link },
    });
    // 'linked': they keep the password of the account they already had.
    res.status(201).json({ ok: true, email: account.email, firebase: link });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
