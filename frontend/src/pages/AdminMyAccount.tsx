import { useState, type ReactNode } from 'react';
import { UserCircleIcon } from '@heroicons/react/24/outline';
import Seo from '../components/Seo.js';
import AdminPasswordDialog from '../components/admin/AdminPasswordDialog.js';
import { AdminTitle, BTN_DANGER, BTN_SMALL } from '../components/admin/adminParts.js';
import { EmailChoices } from '../components/admin/EmailChoices.js';
import { NameForm } from '../components/admin/NameForm.js';
import { OwnMfaDialog, type OwnMfaAction } from '../components/admin/OwnMfaDialog.js';
import { QueryState } from '../components/admin/QueryState.js';
import { CARD } from '../components/bustanStyles.js';
import {
  useOwnAdminAccount,
  useRenameSelf,
  useSignOutEverywhere,
  type OwnAdminAccount,
} from '../hooks/useAdminOwnAccount.js';
import { askAdmin } from '../store/useAdminConfirmStore.js';
import { useAdminStore } from '../store/useAdminStore.js';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={`${CARD} p-4 space-y-3`} aria-labelledby={id}>
      <h2 id={id} className="font-display text-lg font-bold text-white">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Security({ account }: { account: OwnAdminAccount }) {
  const startMfaSetup = useAdminStore((s) => s.startMfaSetup);
  const [dialog, setDialog] = useState<'password' | OwnMfaAction | null>(null);
  const close = () => setDialog(null);
  const left = account.backupCodesLeft;
  const button = `${BTN_SMALL} min-h-[44px]`;

  return (
    <Section id="own-security" title="Password and authenticator">
      <button type="button" onClick={() => setDialog('password')} className={button}>
        Change password
      </button>
      {account.mfaEnabled ? (
        <>
          <p className="text-sm text-white/80">
            Your authenticator is set up.{' '}
            <span className={left <= 2 ? 'text-red-400' : ''}>
              {left} backup code{left === 1 ? '' : 's'} left.
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setDialog('backup-codes')} className={button}>
              New backup codes
            </button>
            <button type="button" onClick={() => setDialog('remove')} className={button}>
              Remove authenticator
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-white/80">
            No authenticator yet. It is asked for at sign-in while two-step sign-in is on.
          </p>
          <button type="button" onClick={startMfaSetup} className={button}>
            Set up an authenticator
          </button>
        </>
      )}
      {dialog === 'password' && <AdminPasswordDialog onClose={close} />}
      {(dialog === 'backup-codes' || dialog === 'remove') && (
        <OwnMfaDialog action={dialog} onClose={close} />
      )}
    </Section>
  );
}

function SignIns({ signIns }: { signIns: OwnAdminAccount['signIns'] }) {
  const signOut = useSignOutEverywhere();
  const ask = async () => {
    const yes = await askAdmin({
      title: 'Sign out everywhere?',
      message:
        'Every device leaves the admin panel, this one too. Your sign-in to the Bustandeen app stays.',
      confirmLabel: 'Sign out everywhere',
      danger: true,
    });
    if (yes) signOut.mutate();
  };
  return (
    <Section id="own-signins" title="Your sign-ins">
      <p className="text-sm text-white/80">
        The last 90 days, up to 20. One you do not know? Change your password.
      </p>
      <ul className="divide-y divide-brand-border">
        {signIns.map((s) => (
          <li key={s.at} className="flex flex-wrap justify-between gap-x-3 py-2 text-sm">
            <span className="text-white">
              {s.browser} on {s.system}
            </span>
            <span className="text-white/80">{new Date(s.at).toLocaleString()}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => void ask()}
        disabled={signOut.isPending}
        className={`${BTN_DANGER} min-h-[44px]`}
      >
        Sign out everywhere
      </button>
    </Section>
  );
}

/** Any admin: their own name, password, second factor, sign-ins and emails (N6). */
export default function AdminMyAccount() {
  const query = useOwnAdminAccount();
  const rename = useRenameSelf();
  const email = useAdminStore((s) => s.email);
  const role = useAdminStore((s) => s.role);
  const account = query.data;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <Seo
        title="My account"
        description="Internal dashboard."
        path="/admin/account"
        index={false}
      />
      <AdminTitle
        icon={UserCircleIcon}
        title="My account"
        subtitle={
          <span className="break-all">
            {email}, {role === 'servant' ? 'Servant' : 'Ansar'}
          </span>
        }
      />
      <QueryState query={query} what="your account" />
      {account && (
        <>
          <Section id="own-name" title="Your name">
            <NameForm
              key={account.displayName}
              label="Your name"
              start={account.displayName ?? ''}
              busy={rename.isPending}
              onSave={(name) => rename.mutate(name)}
            />
          </Section>
          <Security account={account} />
        </>
      )}
      <EmailChoices />
      {account && <SignIns signIns={account.signIns} />}
    </div>
  );
}
