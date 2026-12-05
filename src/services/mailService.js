const nodemailer = require('nodemailer');

module.exports = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log(`[mail skipped - no credentials] to=${to} | ${subject}`);
    return;
  }
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS } });
  await t.sendMail({ from: `"CineBuzz" <${process.env.EMAIL_USER}>`, to, subject, html });
  console.log('Mail sent to', to);
};
