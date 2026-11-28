import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PasswordResetNotification,
  PasswordResetNotifier,
} from '../../../application/ports/out/password-reset-notifier';
import {
  buildPasswordResetUrl,
  DEFAULT_WEB_ORIGIN,
} from './password-reset-url';

// Logs the link. Used when no SMTP server is configured.
@Injectable()
export class LoggingPasswordResetNotifier implements PasswordResetNotifier {
  private readonly logger = new Logger(LoggingPasswordResetNotifier.name);
  private readonly webOrigin: string;

  constructor(config: ConfigService) {
    this.webOrigin = config.get<string>('WEB_ORIGIN', DEFAULT_WEB_ORIGIN);
  }

  async notify(notification: PasswordResetNotification): Promise<void> {
    const url = buildPasswordResetUrl({
      webOrigin: this.webOrigin,
      rawToken: notification.rawToken,
    });
    this.logger.log(url);
  }
}
