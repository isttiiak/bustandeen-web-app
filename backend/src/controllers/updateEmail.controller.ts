import { Request, Response, NextFunction } from 'express';
import * as updateEmailService from '../services/updateEmail.service.js';
import type { CampaignInput } from '../services/updateEmail.service.js';
import type { IUpdateEmailCampaign } from '../models/UpdateEmailCampaign.js';
import { audit } from '../utils/audit.js';
import { inBackground } from '../utils/background.js';
import { handleServiceError } from '../utils/httpError.js';

const idParam = (req: Request): string => {
  const v = req.params['id'];
  return (Array.isArray(v) ? v[0] : v) ?? '';
};

const handle =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await fn(req, res);
    } catch (err) {
      handleServiceError(err, res, next);
    }
  };

export const audienceHandler = handle(async (_req, res) => {
  res.json({ ok: true, ...(await updateEmailService.getAudienceSummary()) });
});

export const listHandler = handle(async (_req, res) => {
  res.json({ ok: true, campaigns: await updateEmailService.listCampaigns() });
});

export const getHandler = handle(async (req, res) => {
  res.json({ ok: true, ...(await updateEmailService.getCampaign(idParam(req))) });
});

/** Answers at once; the server goes on sending when the page is closed. */
const answerAndSend = (res: Response, campaign: IUpdateEmailCampaign): void => {
  inBackground('Update email', updateEmailService.sendCampaign(campaign._id.toString()));
  res.json({ ok: true, campaign: updateEmailService.summarise(campaign) });
};

const record = (req: Request, action: string, c: IUpdateEmailCampaign, recipients: number) =>
  audit(req, action, 'UpdateEmailCampaign', c._id.toString(), { subject: c.subject, recipients });

export const createHandler = handle(async (req, res) => {
  const campaign = await updateEmailService.createCampaign(
    req.body as CampaignInput,
    req.admin!.email
  );
  // Before the first email, so a send that breaks off is still in the audit log.
  await record(req, 'email.update.send', campaign, campaign.recipients.length);
  answerAndSend(res, campaign);
});

/** The open page asks for this when nobody is sending a campaign that should
 *  be: a run ends after some minutes. Not logged, it is the same send. */
export const continueHandler = handle(async (req, res) => {
  answerAndSend(res, await updateEmailService.findCampaign(idParam(req)));
});

const pending = (c: IUpdateEmailCampaign) => updateEmailService.summarise(c).pending;

export const pauseHandler = handle(async (req, res) => {
  const campaign = await updateEmailService.pauseCampaign(idParam(req));
  await record(req, 'email.update.pause', campaign, pending(campaign));
  res.json({ ok: true, campaign: updateEmailService.summarise(campaign) });
});

export const cancelHandler = handle(async (req, res) => {
  const campaign = await updateEmailService.cancelCampaign(idParam(req));
  await record(req, 'email.update.cancel', campaign, pending(campaign));
  res.json({ ok: true, campaign: updateEmailService.summarise(campaign) });
});

export const resumeHandler = handle(async (req, res) => {
  const campaign = await updateEmailService.resumeCampaign(idParam(req));
  await record(req, 'email.update.resume', campaign, pending(campaign));
  answerAndSend(res, campaign);
});

/** Logged: it sends the campaign again to everyone it failed for. */
export const retryHandler = handle(async (req, res) => {
  const campaign = await updateEmailService.retryFailed(idParam(req));
  await record(req, 'email.update.retry', campaign, pending(campaign));
  answerAndSend(res, campaign);
});
