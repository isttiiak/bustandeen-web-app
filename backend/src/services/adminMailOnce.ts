import AdminAccount, { type IAdminAccount } from '../models/AdminAccount.js';

type OnceField = 'digestDay' | 'opsAlertDay' | 'moonMailSlot';
export type Outcome = 'sent' | 'failed' | 'already';

/** One email of a kind per admin per slot (a day, or a day and an hour), also
 *  when Vercel calls the job twice. A send that failed gives the slot back, so
 *  a second call can retry. */
export const oncePer = async (
  account: Pick<IAdminAccount, '_id'>,
  field: OnceField,
  slot: string,
  send: () => Promise<boolean>
): Promise<Outcome> => {
  const claimed = await AdminAccount.updateOne(
    { _id: account._id, [field]: { $ne: slot } },
    { $set: { [field]: slot } }
  );
  if (claimed.modifiedCount === 0) return 'already';
  if (await send()) return 'sent';
  await AdminAccount.updateOne({ _id: account._id }, { $set: { [field]: null } });
  return 'failed';
};

export const countOf = (outcomes: Outcome[], outcome: Outcome): number =>
  outcomes.filter((o) => o === outcome).length;
