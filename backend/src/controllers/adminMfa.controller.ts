import { Request, Response, NextFunction } from 'express';
import * as adminMfaService from '../services/adminMfa.service.js';
import { audit } from '../utils/audit.js';
import * as adminSettingService from '../services/adminSetting.service.js';
import { handleServiceError } from '../utils/httpError.js';

export const startEnrolmentHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await adminMfaService.startEnrolment(req.admin!.uid);
    res.json({ ok: true, ...result });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const confirmEnrolmentHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { backupCodes, proof } = await adminMfaService.confirmEnrolment(
      req.admin!.uid,
      (req.body as { code: string }).code
    );
    await audit(req, 'account.mfaEnrolled', 'AdminAccount', req.admin!.email);
    res.json({ ok: true, backupCodes, mfaProof: proof });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const verifyHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await adminMfaService.verifyCode(
      req.admin!.uid,
      (req.body as { code: string }).code
    );
    if (result.usedBackupCode) {
      await audit(req, 'account.mfaBackupCodeUsed', 'AdminAccount', req.admin!.email, {
        backupCodesLeft: result.backupCodesLeft,
      });
    }
    res.json({
      ok: true,
      mfaProof: result.proof,
      usedBackupCode: result.usedBackupCode,
      backupCodesLeft: result.backupCodesLeft,
    });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** Servant-only: the two-step sign-in switch for every admin. */
export const getPolicyHandler = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.json({ ok: true, ...(await adminSettingService.getAdminSettings()) });
  } catch (err) {
    next(err);
  }
};

export const setPolicyHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { mfaRequired } = req.body as { mfaRequired: boolean };
    const settings = await adminSettingService.setAdminMfaRequired(mfaRequired, req.admin!.email);
    await audit(
      req,
      mfaRequired ? 'account.mfaPolicyOn' : 'account.mfaPolicyOff',
      'AdminSetting',
      'global'
    );
    res.json({ ok: true, ...settings });
  } catch (err) {
    next(err);
  }
};

/** Servant-only: an admin lost their authenticator; they enrol again. */
export const resetHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const account = await adminMfaService.resetMfa(req.params.id as string);
    await audit(req, 'account.mfaReset', 'AdminAccount', String(account._id), {
      email: account.email,
    });
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

/** New backup codes for the signed-in admin; shown once. */
export const renewBackupCodesHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code } = req.body as { code: string };
    const backupCodes = await adminMfaService.renewBackupCodes(req.admin!.uid, code);
    await audit(req, 'account.mfaBackupCodesRenewed', 'AdminAccount', req.admin!.email);
    res.json({ ok: true, backupCodes });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};

export const removeOwnHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { code } = req.body as { code: string };
    await adminMfaService.removeOwnMfa(req.admin!.uid, code);
    await audit(req, 'account.mfaRemoved', 'AdminAccount', req.admin!.email);
    res.json({ ok: true });
  } catch (err) {
    handleServiceError(err, res, next);
  }
};
