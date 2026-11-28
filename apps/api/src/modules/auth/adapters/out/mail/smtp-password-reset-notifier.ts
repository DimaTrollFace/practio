import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';
import { PasswordResetConfig } from '../../../application/ports/out/password-reset-config';
import {
  PasswordResetNotification,
  PasswordResetNotifier,
} from '../../../application/ports/out/password-reset-notifier';
import {
  buildPasswordResetUrl,
  DEFAULT_WEB_ORIGIN,
} from './password-reset-url';
import { renderHtmlTemplate, renderTextTemplate } from './render-template';
import htmlTemplate from './templates/password-reset.html?raw';
import textTemplate from './templates/password-reset.txt?raw';

const SUBJECT = 'Reset your Practio password';
const DEFAULT_SMTP_PORT = 587;
const DEFAULT_MAIL_FROM = 'Practio <no-reply@practio.dev>';
const SECONDS_PER_MINUTE = 60;

// Mails the reset link through the SMTP server from the SMTP_* variables.
export class SmtpPasswordResetNotifier implements PasswordResetNotifier {
  private readonly transporter: Transporter;
  private readonly from: string;
  private readonly webOrigin: string;
  private readonly expiresInMinutes: number;

  constructor(config: ConfigService, resetConfig: PasswordResetConfig) {
    this.transporter = createTransport(this.readSmtpOptions(config));
    this.from = config.get<string>('MAIL_FROM', DEFAULT_MAIL_FROM);
    this.webOrigin = config.get<string>('WEB_ORIGIN', DEFAULT_WEB_ORIGIN);
    this.expiresInMinutes = Math.ceil(
      resetConfig.ttlSeconds() / SECONDS_PER_MINUTE,
    );
  }

  async notify(notification: PasswordResetNotification): Promise<void> {
    const resetUrl = buildPasswordResetUrl({
      webOrigin: this.webOrigin,
      rawToken: notification.rawToken,
    });
    const values = { resetUrl, expiresInMinutes: this.expiresInMinutes };
    const text = renderTextTemplate({ template: textTemplate, values });
    const html = renderHtmlTemplate({ template: htmlTemplate, values });

    await this.transporter.sendMail({
      from: this.from,
      to: notification.email,
      subject: SUBJECT,
      text,
      html,
    });
  }

  private readSmtpOptions(config: ConfigService): SMTPTransport.Options {
    const host = config.get<string>('SMTP_HOST');
    const port = this.readPort(config);
    const isSecure = config.get<string>('SMTP_SECURE') === 'true';
    const options: SMTPTransport.Options = { host, port, secure: isSecure };
    const user = config.get<string>('SMTP_USER');
    if (!user) return options;

    const pass = config.get<string>('SMTP_PASSWORD');
    const auth = { user, pass };

    return { ...options, auth };
  }

  private readPort(config: ConfigService): number {
    const configured = config.get('SMTP_PORT', DEFAULT_SMTP_PORT);
    const port = Number(configured);
    if (!Number.isSafeInteger(port) || port <= 0) {
      throw new Error('SMTP_PORT must be a positive integer');
    }

    return port;
  }
}
