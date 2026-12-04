import nodemailer, { type Transporter } from 'nodemailer';
import { env, hasSmtpConfig } from '../config/environment.ts';

export type EmailDeliveryStatus = 'sent' | 'not_configured' | 'failed';

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!hasSmtpConfig()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
}

export async function sendMailIfConfigured(options: {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}): Promise<EmailDeliveryStatus> {
  const transporter = getTransporter();
  if (!transporter) {
    return 'not_configured';
  }

  try {
    await transporter.sendMail({
      from: env.smtp.from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      replyTo: options.replyTo,
    });
    return 'sent';
  } catch (err) {
    if (!env.isTest) {
      console.error(
        '[Mailer] Delivery failed:',
        err instanceof Error ? err.message : 'Unknown error'
      );
    }
    return 'failed';
  }
}
