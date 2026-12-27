import 'dotenv/config';
import admin from 'firebase-admin';
import mongoose from 'mongoose';
import { DB_NAME, assertWriteAllowed, mongoHost } from '../config/database.js';
import { initFirebaseAdmin } from '../config/firebaseAdmin.js';
import { createSpareServant, spareServantProblem } from '../services/spareServant.service.js';

/**
 * NL7: makes the spare Servant, the sealed account for the day the Servant
 * cannot sign in (ops/recovery/README.md).
 *
 *   npm run admin:spare-servant -- --email someone@example.com                        dry run
 *   npm run admin:spare-servant -- --email someone@example.com --apply --production   make it
 *
 * It prints the password once. Run it yourself, in your own terminal, write the
 * password on paper, and clear the screen. To undo: deactivate the account
 * under Manage Ansars.
 */

const APPLY = process.argv.includes('--apply');
const at = process.argv.indexOf('--email');
const email = at === -1 ? '' : (process.argv[at + 1] ?? '').trim().toLowerCase();
const say = (line: string) => process.stdout.write(`${line}\n`);

async function main(): Promise<void> {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Usage: --email <address without a Bustandeen login> [--apply --production]');
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  assertWriteAllowed(uri, APPLY, process.argv);
  initFirebaseAdmin();
  await mongoose.connect(uri, { dbName: DB_NAME });
  say(`Database: ${mongoHost(uri)}. Firebase project: ${process.env.FIREBASE_PROJECT_ID ?? '?'}`);

  if (!APPLY) {
    const problem = await spareServantProblem(admin.auth(), email);
    if (problem) throw new Error(problem);
    say(`Dry run: ${email} can become the spare Servant. Nothing was written.`);
  } else {
    const { account, password } = await createSpareServant(admin.auth(), email);
    say(`Made: ${account.email}. Its password, shown only now:\n\n    ${password}\n`);
    say('Write it on paper, try it once at the admin sign-in, seal it, and clear this screen.');
  }
  await mongoose.disconnect();
}

main().catch(async (err: unknown) => {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
