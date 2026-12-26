import nodemailer from 'nodemailer';

/**
 * Lets the real email service "send" without a mail server. Call it before
 * the first email of a test file (transports are cached). Set `fails` on the
 * result to a function of the address to make those sends fail.
 */
export function stubMail() {
  const mail = { sent: [], messages: [], fails: () => false };
  process.env.ZOHO_SMTP_HOST = 'smtp.test.invalid';
  process.env.ZOHO_SMTP_PORT = '465';
  for (const box of ['SADAQAH', 'ANSAR', 'ISTIAK']) {
    process.env[`${box}_SMTP_USER`] = `${box.toLowerCase()}@test.invalid`;
    process.env[`${box}_SMTP_PASS`] = 'unused';
  }
  nodemailer.createTransport = () => ({
    sendMail: async (message) => {
      if (mail.fails(message.to)) throw new Error('535 refused');
      mail.sent.push(message.to);
      mail.messages.push(message);
      return { messageId: `<${mail.sent.length}@test.invalid>` };
    },
  });
  return mail;
}
