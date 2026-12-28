# When the Servant cannot sign in (NL7)

The panel has one Servant. An Ansar cannot become one, and the panel cannot make one, on purpose: whoever
took over an admin session could otherwise keep it. So there are two ways back: the ordinary ones below, and
a spare Servant that is sealed until the day it is needed.

## Ways back, the easiest first

| What is lost                              | What to do                                                                                                                                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The password                              | "Forgot password?" on the admin sign-in page. The link comes to the Servant's mailbox.                                                                                            |
| The authenticator (only with two-step on) | One of the backup codes. Without any: `npm run admin:reset-mfa --prefix backend -- --email <address>`, first as a dry run, then with `--apply --production`.                      |
| The mailbox too                           | Firebase console > Authentication > Users > the Servant > Reset password needs that mailbox, so repair the mailbox first (the domain and Zoho), or use the spare Servant.         |
| The Firebase login was deleted            | Make it again in the Firebase console with the same email, then use "Forgot password?" once: that also confirms the address. At the next sign-in the panel connects it by itself. |
| The Servant is not reachable at all       | The spare Servant.                                                                                                                                                                |
| The panel or the site is down             | Not a sign-in problem: Vercel > Deployments (roll back to the last good one), then Atlas. For lost data see [ops/backup](../backup/README.md).                                    |

## Making the spare Servant (once, about ten minutes)

1. Decide who keeps it: one person you trust with everything, who can be reached when you cannot.
2. Choose an email address that has **no** Bustandeen login, best one that is not on the bustandeen.com
   domain, so that it still works when the domain or Zoho does not.
3. In your own terminal, with `backend/.env` on the production database, first the dry run:
   ```
   npm run admin:spare-servant --prefix backend -- --email <address>
   ```
   Check the database and the Firebase project it names. Then:
   ```
   npm run admin:spare-servant --prefix backend -- --email <address> --apply --production
   ```
4. It prints the password **once**. Write it on paper with the address and `https://admin.bustandeen.com`.
   Never photograph it, and never send it in a message. Clear the terminal.
5. Try it once in a private window. Every admin gets an email that the spare account was used; that is the
   test. With two-step sign-in on, it sets up an authenticator now: put the backup codes on the same paper.
6. Seal the paper in an envelope, sign over the flap, write the date on it, and hand it over.

Once a year: open it, try it, change the password (My account), and seal it again.

## Using it

1. Tell the others first: they all get an email the moment it is used.
2. Sign in with the address and password on the paper. It can do everything the Servant can.
3. Lost Servant account: Manage Ansars > Send reset link, or Deactivate if someone else has it.
4. Afterwards deactivate the spare account and make a new one, with another address.

## Keep these too, in your password manager

`FIELD_ENCRYPTION_KEY` (without it Rayhanah data and notes cannot be read, not even from a backup), the
backup passphrase, and the logins of Vercel, Atlas, Firebase, Zoho, GitHub and the domain registrar.
