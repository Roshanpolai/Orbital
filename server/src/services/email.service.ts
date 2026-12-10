import nodemailer from 'nodemailer';
import { env } from '../config/env';

function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST.trim() && env.SMTP_USER.trim() && env.SMTP_PASS.trim());
}

function createTransporter() {
  return nodemailer.createTransport({
    host: env.SMTP_HOST.trim(),
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: {
      user: env.SMTP_USER.trim(),
      pass: env.SMTP_PASS.trim(),
    },
  });
}

export async function sendPasswordResetEmail(toEmail: string, resetUrl: string): Promise<void> {
  if (!isSmtpConfigured()) {
    if (env.NODE_ENV === 'production') {
      console.error(
        `[Email] SMTP is not configured in production; cannot send password reset email to ${toEmail}`
      );
    }
    return;
  }

  const transporter = createTransporter();

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: toEmail,
    subject: 'Reset your TeamFlow AI password',
    text: `You requested a password reset for your TeamFlow AI account.\n\nOpen this link within 15 minutes to set a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <h2 style="margin: 0 0 12px; color: #4f46e5;">Reset your password</h2>
        <p style="font-size: 14px; line-height: 1.5; color: #334155;">
          You requested a password reset for your TeamFlow AI account. This link expires in 15 minutes.
        </p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="display: inline-block; background: #4f46e5; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 14px;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 12px; color: #64748b;">
          If you did not request this reset, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}
