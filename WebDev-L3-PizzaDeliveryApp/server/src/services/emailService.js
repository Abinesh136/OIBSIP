const nodemailer = require('nodemailer');
const DevEmail = require('../models/DevEmail');

let transporter = null;

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

async function sendEmail({
  to,
  subject,
  text,
  html,
  category = 'general',
  actionUrl = '',
  actionLabel = '',
}) {
  const from = process.env.SMTP_FROM || 'Forno Vivo Pizzeria <noreply@fornovivo.com>';
  let delivery = 'dev_mailbox';

  const smtp = getTransporter();
  if (smtp) {
    try {
      await smtp.sendMail({ from, to, subject, text, html });
      delivery = 'smtp';
      console.log(`[Email] Sent via SMTP to ${to}: "${subject}"`);
    } catch (err) {
      console.error(`[Email] SMTP send failed (${err.message}); falling back to Dev Mailbox.`);
      delivery = 'dev_mailbox';
    }
  } else {
    console.log(`[Email/DevMailbox] To: ${to} | Subject: ${subject}${actionUrl ? ` | Link: ${actionUrl}` : ''}`);
  }

  // Persist to DevEmail collection so evaluators & interns can test email links immediately without external SMTP
  const saved = await DevEmail.create({
    to: String(to).toLowerCase(),
    from,
    subject,
    category,
    text,
    html,
    actionUrl,
    actionLabel,
  });

  return { delivery, devEmailId: saved._id };
}

function buildVerificationEmail({ name, verifyUrl }) {
  const subject = 'Verify your Forno Vivo Pizzeria account';
  const text = `Hi ${name},\n\nWelcome to Forno Vivo! Please verify your email address to start ordering wood-fired pizzas:\n${verifyUrl}\n\nThis link expires in 24 hours.`;
  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 540px; margin: 0 auto; background: #FFFDF8; border: 1px solid #E8DFD1; border-radius: 14px; overflow: hidden;">
      <div style="background: #1C1917; color: #FFF8EE; padding: 24px 28px;">
        <h2 style="margin: 0; font-size: 22px;">Forno Vivo Pizzeria</h2>
        <p style="margin: 6px 0 0; color: #D6CCC2; font-size: 13px;">Wood-Fired Artisan Delivery</p>
      </div>
      <div style="padding: 28px; color: #292524;">
        <h3 style="margin-top: 0;">Verify your email, ${name}</h3>
        <p style="line-height: 1.6;">Thanks for registering! Click the button below to confirm your email address and unlock custom pizza crafting and live order tracking.</p>
        <p style="margin: 26px 0;">
          <a href="${verifyUrl}" style="background: #C84B31; color: #FFFFFF; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Verify Email Address</a>
        </p>
        <p style="font-size: 12px; color: #78716C;">Or copy this link: ${verifyUrl}</p>
      </div>
    </div>
  `;
  return { subject, text, html, actionUrl: verifyUrl, actionLabel: 'Verify Email Address' };
}

function buildPasswordResetEmail({ name, resetUrl }) {
  const subject = 'Reset your Forno Vivo password';
  const text = `Hi ${name},\n\nWe received a request to reset your password. Use this link within 15 minutes:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 540px; margin: 0 auto; background: #FFFDF8; border: 1px solid #E8DFD1; border-radius: 14px; overflow: hidden;">
      <div style="background: #1C1917; color: #FFF8EE; padding: 24px 28px;">
        <h2 style="margin: 0; font-size: 22px;">Forno Vivo Security</h2>
      </div>
      <div style="padding: 28px; color: #292524;">
        <h3 style="margin-top: 0;">Password Reset Request</h3>
        <p style="line-height: 1.6;">Hi ${name}, click the button below to set a new password. This link expires in 15 minutes.</p>
        <p style="margin: 26px 0;">
          <a href="${resetUrl}" style="background: #C84B31; color: #FFFFFF; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Reset Password</a>
        </p>
        <p style="font-size: 12px; color: #78716C;">Link: ${resetUrl}</p>
      </div>
    </div>
  `;
  return { subject, text, html, actionUrl: resetUrl, actionLabel: 'Reset Password' };
}

function buildLowStockEmail({ items, triggeredBy }) {
  const rows = items
    .map(
      (i) =>
        `<tr>
          <td style="padding: 8px 12px; border-bottom: 1px solid #E7E5E4; font-weight: 600;">${i.name}</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #E7E5E4; text-transform: capitalize;">${i.category}</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #E7E5E4; color: #B91C1C; font-weight: 700;">${i.stock} ${i.unit}</td>
          <td style="padding: 8px 12px; border-bottom: 1px solid #E7E5E4;">&lt; ${i.threshold} ${i.unit}</td>
        </tr>`
    )
    .join('');

  const subject = `[LOW STOCK ALERT] ${items.length} inventory item${items.length > 1 ? 's' : ''} below threshold`;
  const text = `Forno Vivo Automated Inventory Monitor (${triggeredBy})\n\nThe following items are below threshold:\n` +
    items.map((i) => `- ${i.name} (${i.category}): ${i.stock} ${i.unit} remaining (threshold: ${i.threshold})`).join('\n');

  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; background: #FFFDF8; border: 1px solid #FECACA; border-radius: 14px; overflow: hidden;">
      <div style="background: #991B1B; color: #FFFFFF; padding: 20px 26px;">
        <h2 style="margin: 0; font-size: 20px;">Automated Low-Stock Inventory Alert</h2>
        <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Triggered by: ${triggeredBy.toUpperCase()} monitor</p>
      </div>
      <div style="padding: 24px;">
        <p style="margin-top: 0; color: #292524;">Please restock the following kitchen ingredients soon to avoid order interruptions:</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <thead>
            <tr style="background: #F5F5F4; text-align: left;">
              <th style="padding: 8px 12px;">Ingredient</th>
              <th style="padding: 8px 12px;">Category</th>
              <th style="padding: 8px 12px;">Current Stock</th>
              <th style="padding: 8px 12px;">Threshold</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </div>
  `;

  return { subject, text, html };
}

module.exports = {
  isSmtpConfigured,
  sendEmail,
  buildVerificationEmail,
  buildPasswordResetEmail,
  buildLowStockEmail,
};
