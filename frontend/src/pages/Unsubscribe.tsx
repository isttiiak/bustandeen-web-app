import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { CheckCircleIcon, EnvelopeIcon, ExclamationCircleIcon } from '@heroicons/react/24/outline';
import { AuthHero, AuthShell, ErrorNote, TEXT_ACTION } from '../components/auth/authParts.js';
import { BTN_PRIMARY, BTN_SECONDARY } from '../components/bustanStyles.js';
import { useEmailUpdatesLink } from '../hooks/useEmailUpdatesLink.js';

// The "Stop update emails" link in our emails. Nothing changes until the button
// is pressed: mail scanners open every link they see.
export default function Unsubscribe() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const change = useEmailUpdatesLink();

  const refused = axios.isAxiosError(change.error) && change.error.response?.status === 400;
  const failed = change.isError && !refused;
  const off = change.data?.on === false;

  if (!token || refused) {
    return (
      <AuthShell>
        <AuthHero
          icon={<ExclamationCircleIcon className="w-7 h-7 text-red-400" />}
          title={t('unsubscribe.invalidTitle')}
          subtitle={t('unsubscribe.invalidDesc')}
        >
          <Link to="/settings/privacy" className={`${BTN_PRIMARY} w-full py-3 mt-6`}>
            {t('unsubscribe.openSettings')}
          </Link>
        </AuthHero>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthHero
        icon={
          change.data ? (
            <CheckCircleIcon className="w-7 h-7" />
          ) : (
            <EnvelopeIcon className="w-7 h-7" />
          )
        }
        title={t(
          !change.data
            ? 'unsubscribe.askTitle'
            : off
              ? 'unsubscribe.offTitle'
              : 'unsubscribe.onTitle'
        )}
        subtitle={
          <span role="status">
            {t(
              !change.data
                ? 'unsubscribe.askDesc'
                : off
                  ? 'unsubscribe.offDesc'
                  : 'unsubscribe.onDesc'
            )}
          </span>
        }
      >
        <div className="mt-6 space-y-4">
          {failed && <ErrorNote>{t('unsubscribe.failed')}</ErrorNote>}
          <button
            type="button"
            onClick={() => change.mutate({ token, on: off })}
            disabled={change.isPending}
            className={`${off ? BTN_SECONDARY : BTN_PRIMARY} w-full py-3`}
          >
            {t(off ? 'unsubscribe.turnOn' : 'unsubscribe.turnOff')}
          </button>
          <Link to="/" className={`${TEXT_ACTION} text-sm inline-block`}>
            {t('unsubscribe.toApp')}
          </Link>
        </div>
      </AuthHero>
    </AuthShell>
  );
}
