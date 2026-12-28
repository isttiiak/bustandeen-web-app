import type { AddPastCycleVars, EndMark, StartMark } from '../../hooks/useCycle.js';
import { isMarkComplete } from './CycleMomentQuestions.js';
import type { School } from './RayhanahSchoolQuestion.js';

/** She does not remember when on that day it was. No mark is sent for the day, and the server
 * then excuses it as a whole (backend/src/utils/cycleExcusal.ts). */
export const FORGOTTEN = 'forgotten';

/** Her answer about the first or last day of a past period; null until she gives one. */
export type PastAnswer<M extends StartMark | EndMark> = M | typeof FORGOTTEN | null;

export interface PastPeriod {
  startDate: string;
  endDate: string;
  type: 'hayd' | 'nifas';
  start: PastAnswer<StartMark>;
  end: PastAnswer<EndMark>;
}

/** Both days are chosen, and everything asked about each of them is answered. */
export function isPastPeriodAnswered(p: PastPeriod, school: School): boolean {
  return (
    p.startDate !== '' &&
    p.endDate !== '' &&
    (p.start === FORGOTTEN || isMarkComplete('start', school, p.start)) &&
    (p.end === FORGOTTEN || isMarkComplete('end', school, p.end))
  );
}

/** What is sent. `chosenSchool` only when she was asked for it in this dialog. */
export function pastPeriodRequest(p: PastPeriod, chosenSchool: School | null): AddPastCycleVars {
  return {
    startDate: p.startDate,
    endDate: p.endDate,
    type: p.type,
    ...(p.start && p.start !== FORGOTTEN ? { startMark: p.start } : {}),
    ...(p.end && p.end !== FORGOTTEN ? { endMark: p.end } : {}),
    ...(chosenSchool ? { madhab: chosenSchool } : {}),
  };
}
