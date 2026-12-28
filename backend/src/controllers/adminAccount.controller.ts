import { Request, Response, NextFunction } from 'express';
import AdminAccount from '../models/AdminAccount.js';
import * as adminAccountService from '../services/adminAccount.service.js';
import * as adminMfaService from '../services/adminMfa.service.js';
import { getEmailChoices, setEmailChoices } from '../services/adminNotify.service.js';
import type { AdminEmailChoices } from '../models/AdminAccount.js';
import { logAdminAction } from '../services/adminAudit.service.js';
import { audit } from '../utils/audit.js';
import { handleServiceError } from '../utils/httpError.js';

/**
 * Confirms an admin's Firebase sign-in actually maps to an active
 * AdminAccount row, and tells the frontend which role it holds. Also stamps
 * lastLoginAt, the only place that field is ever written: the panel asks on
 * every page load, so it means "last active". Real sign-ins are in the audit
 * log (adminSignIn.service).
 */
export const sessionHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.admin) {
      res.status(401).json({ ok: false, error: 'admin_session_required' });
      return;
    }
    const account = await AdminAccount.findOneAndUpdate(
      { firebaseUid: req.admin.uid },
      { $set: { lastLoginAt: new Date() } }
    );
    res.json({
      ok: true,
      email: req.admin.email,
      displayName: account?.displayName ?? null,
      role: req.admin.role,
      ansarDomain: req.admin.ansarDomain,
      // 'ok' | 'verify' (enter a code) | 'enroll' (set up the authenticator)
      mfa: req.admin.mfa,
      mfaRequired: req.admin.mfaRequired,
      mfaEnrolled: req.admin.mfaEnrolled,
    });
  } catch (err) {
    next(err);
  }
};

export const listHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const accounts = await adminAccountService.listAdminAccounts();
    res.json({
      ok: true,
      accounts: accounts.map((a) => ({
        id: a._id,
        email: a.email,
        displayName: a.displayName,
        role: a.role,
        ansarDomain: a.ansarDomain,
        active: a.active,
        spare: !!a.spare,
        createdBy: a.createdBy,
        createdAt: a.createdAt,
        lastActiveAt: a.lastLoginAt,
        mfaEnabled: !!a.totpSecretEnc,
      })),
    });
  } catch (err) {
    next(err);
  }
};

/** Servant-only: another admin's display name. */
export const renameHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { displayName } = req.body as { displayName: string };
    const account = await adminAccountService.renameAdminAccount(
      req.params.id as string,
      displayName
    );
    await audit(req, 'account.rename', 'AdminAccount', String(account._id), {
      email: account.email,
      name: account.displayName,
    });
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const setDomainHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { ansarDomain } = req.body as { ansarDomain: 'sadaqah' | 'general' };
    const account = await adminAccountService.setAdminAccountDomain(
      req.params.id as string,
      ansarDomain
    );
    await audit(req, 'account.setDomain', 'AdminAccount', String(account._id), { ansarDomain });
    res.json({ ok: true, account: { id: account._id, ansarDomain: account.ansarDomain } });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const setActiveHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { active } = req.body as { active: boolean };
    const account = await adminAccountService.setAdminAccountActive(
      req.params.id as string,
      active,
      req.admin!.email
    );
    await audit(
      req,
      active ? 'account.activate' : 'account.deactivate',
      'AdminAccount',
      String(account._id)
    );
    res.json({ ok: true, account: { id: account._id, active: account.active } });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** Any admin, right after changing their own password in the panel. */
export const passwordChangedHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await adminAccountService.endOtherSessions(req.admin!.uid, req.admin!.authTime);
    await audit(req, 'account.passwordChanged', 'AdminAccount', req.admin!.email);
    // Ending the other sessions also ended this one's MFA proof (issued
    // before the new sign-in time): hand back a fresh one.
    res.json({ ok: true, mfaProof: await adminMfaService.reissueProof(req.admin!.uid) });
  } catch (err) {
    next(err);
  }
};

/** Servant-only: email an admin a link to set a new password. */
export const sendPasswordResetHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const account = await adminAccountService.sendAdminPasswordReset(req.params.id as string);
    await audit(req, 'account.sendPasswordReset', 'AdminAccount', String(account._id), {
      email: account.email,
    });
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** Looking an address up is quick and sending an email is not, so every answer
 *  takes at least this long: the time does not tell who is an admin. */
const FORGOT_PASSWORD_MS = process.env.NODE_ENV === 'test' ? 0 : 3000;

/** POST /auth/forgot-password (public): the same answer for every address. */
export const forgotPasswordHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email } = req.body as { email: string };
    const ask = async () => {
      const outcome = await adminAccountService.requestAdminPasswordReset(email);
      if (!outcome) return;
      const { account, problem } = outcome;
      await logAdminAction({
        actorEmail: account.email,
        actorUid: account.firebaseUid,
        actorRole: account.role,
        action: 'account.forgotPassword',
        targetType: 'AdminAccount',
        targetId: String(account._id),
        metadata: { sent: !problem, ...(problem ? { problem } : {}) },
      });
    };
    await Promise.all([ask(), new Promise((done) => setTimeout(done, FORGOT_PASSWORD_MS))]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};

/** GET /auth/email-choices: only the emails this admin can get at all. */
export const emailChoicesHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, choices: await getEmailChoices(req.admin!.uid) });
  } catch (err) {
    next(err);
  }
};

export const setEmailChoicesHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const change = req.body as Partial<AdminEmailChoices>;
    const choices = await setEmailChoices(req.admin!.uid, change);
    await audit(req, 'account.emailChoices', 'AdminAccount', req.admin!.email, { ...change });
    res.json({ ok: true, choices });
  } catch (err) {
    next(err);
  }
};

export const ownAccountHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, account: await adminAccountService.getOwnAccount(req.admin!.uid) });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const renameSelfHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { displayName } = req.body as { displayName: string };
    const account = await adminAccountService.renameSelf(req.admin!.uid, displayName);
    await audit(req, 'account.rename', 'AdminAccount', String(account._id), {
      name: account.displayName,
    });
    res.json({ ok: true, displayName: account.displayName });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** Every sign-in of this admin ends, this one too. Their sign-in to the app
 *  itself, if they have one, is left alone. */
export const signOutEverywhereHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await adminAccountService.endOtherSessions(req.admin!.uid, undefined);
    await audit(req, 'account.signOutEverywhere', 'AdminAccount', req.admin!.email);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
};
