import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';
import { Environment } from '../../../../../shared/config/environment';
import { PasswordResetConfig } from '../../../application/ports/out/password-reset-config';
import {
  PasswordResetNotification,
  PasswordResetNotifier,
} from '../../../application/ports/out/password-reset-notifier';
import { buildPasswordResetUrl } from './password-reset-url';
import { renderHtmlTemplate, renderTextTemplate } from './render-template';
import htmlTemplate from './templates/password-reset.html?raw';
import textTemplate from './templates/password-reset.txt?raw';

const SUBJECT = 'Reset your Practio password';
const SECONDS_PER_MINUTE = 60;

// Mails the reset link through the SMTP server from the SMTP_* variables.
export class SmtpPasswordResetNotifier implements PasswordResetNotifier {
  private readonly transporter: Transporter;
  private readonly from: string;
  private readonly webOrigin: string;
  private readonly expiresInMinutes: number;

  constructor(
    config: ConfigService<Environment, true>,
    resetConfig: PasswordResetConfig,
  ) {
    this.transporter = createTransport(this.readSmtpOptions(config));
    this.from = config.get('MAIL_FROM', { infer: true });
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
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

  private readSmtpOptions(
    config: ConfigService<Environment, true>,
  ): SMTPTransport.Options {
    const host = config.get('SMTP_HOST', { infer: true });
    const port = config.get('SMTP_PORT', { infer: true });
    const isSecure = config.get('SMTP_SECURE', { infer: true });
    const options: SMTPTransport.Options = { host, port, secure: isSecure };
    const user = config.get('SMTP_USER', { infer: true });
    if (!user) return options;

    const pass = config.get('SMTP_PASSWORD', { infer: true });
    const auth = { user, pass };

    return { ...options, auth };
  }
}
