// Sends email through Brevo or Resend (set the key in backend/.env).
// With no key set, emails are printed to the terminal instead, so you can still test locally.
const outbox = []; // newest last; used by the tests and for local development

function appUrl() {
  return (process.env.APP_URL || `http://localhost:${process.env.PORT || 5050}`).replace(/\/$/, '');
}

async function sendMail({ to, subject, html, text }) {
  const fromEmail = process.env.MAIL_FROM_EMAIL;
  const fromName = process.env.MAIL_FROM_NAME || 'EV Training School';
  try {
    if (process.env.BREVO_API_KEY && fromEmail) {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ sender: { name: fromName, email: fromEmail }, to: [{ email: to }], subject, htmlContent: html, textContent: text })
      });
      if (!r.ok) throw new Error('Brevo error ' + r.status + ' ' + (await r.text()));
      return { sent: true };
    }
    if (process.env.RESEND_API_KEY && fromEmail) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ from: `${fromName} <${fromEmail}>`, to: [to], subject, html, text })
      });
      if (!r.ok) throw new Error('Resend error ' + r.status + ' ' + (await r.text()));
      return { sent: true };
    }
  } catch (err) {
    console.error('Email failed:', err.message);
    return { sent: false };
  }
  outbox.push({ to, subject, text, html });
  if (outbox.length > 50) outbox.shift();
  if (process.env.NODE_ENV === 'production') console.warn('Email not configured: set BREVO_API_KEY or RESEND_API_KEY. Not sent to', to);
  else console.log(`\n[email not configured] To: ${to}\n${subject}\n${text}\n`);
  return { sent: false, dev: true };
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function verificationEmail(name, link) {
  return {
    subject: 'Verify your email for EV Training School',
    text: `Hello ${name},\n\nPlease verify your email address by opening this link (valid for 24 hours):\n${link}\n\nIf you did not create this account, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #d9e4e1;border-radius:12px">
      <h2 style="color:#0d7a70;margin-top:0">EV Training School</h2>
      <p>Hello ${esc(name)},</p>
      <p>Please confirm your email address to start buying and learning courses.</p>
      <p><a href="${esc(link)}" style="display:inline-block;background:#0d7a70;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">Verify my email</a></p>
      <p style="color:#526662;font-size:13px">This link works for 24 hours and can be used once. If you did not create this account, ignore this email.</p></div>`
  };
}

function resetEmail(name, link) {
  return {
    subject: 'Reset your EV Training School password',
    text: `Hello ${name},\n\nOpen this link to choose a new password (valid for 1 hour):\n${link}\n\nIf you did not ask for this, ignore this email. Your password stays the same.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #d9e4e1;border-radius:12px">
      <h2 style="color:#0d7a70;margin-top:0">EV Training School</h2><p>Hello ${esc(name)},</p>
      <p>We received a request to reset your password.</p>
      <p><a href="${esc(link)}" style="display:inline-block;background:#0d7a70;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">Choose a new password</a></p>
      <p style="color:#526662;font-size:13px">This link works for 1 hour and can be used once. If you did not ask for this, ignore this email.</p></div>`
  };
}

module.exports = { sendMail, verificationEmail, resetEmail, appUrl, outbox };
