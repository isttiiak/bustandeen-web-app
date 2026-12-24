import axios from 'axios';
import type { useTranslation } from 'react-i18next';

/** Why a second-factor code or setup was refused. */
export const mfaErrorText = (err: unknown, t: ReturnType<typeof useTranslation>['t']): string => {
  if (axios.isAxiosError(err)) {
    if (err.response?.status === 429) {
      return t('adminMfa.tooMany', 'Too many attempts. Please wait 15 minutes and try again.');
    }
    const code = (err.response?.data as { error?: string } | undefined)?.error;
    if (code === 'mfa_code_invalid') {
      return t(
        'adminMfa.invalid',
        'That code did not work. Check that the time on your phone is set automatically, then try the next code.'
      );
    }
    if (code === 'mfa_enrolment_expired') {
      return t('adminMfa.expired', 'This setup took longer than 10 minutes. Please start again.');
    }
  }
  return t('adminMfa.failed', 'Something went wrong. Please try again.');
};
