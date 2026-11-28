import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../../../../../shared/config/environment';
import {
  PasswordResetNotification,
  PasswordResetNotifier,
} from '../../../application/ports/out/password-reset-notifier';
import { buildPasswordResetUrl } from './password-reset-url';

// Logs the link. Used when no SMTP server is configured.
@Injectable()
export class LoggingPasswordResetNotifier implements PasswordResetNotifier {
  private readonly logger = new Logger(LoggingPasswordResetNotifier.name);
  private readonly webOrigin: string;

  constructor(config: ConfigService<Environment, true>) {
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
  }

  async notify(notification: PasswordResetNotification): Promise<void> {
    const url = buildPasswordResetUrl({
      webOrigin: this.webOrigin,
      rawToken: notification.rawToken,
    });
    this.logger.log(url);
  }
}
