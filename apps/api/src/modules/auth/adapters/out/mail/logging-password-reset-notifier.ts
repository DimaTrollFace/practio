import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PasswordResetNotification,
  PasswordResetNotifier,
} from '../../../application/ports/out/password-reset-notifier';

const DEFAULT_WEB_ORIGIN = 'http://localhost:4200';

// Logs the link. Sending mail is a later adapter of the same port.
@Injectable()
export class LoggingPasswordResetNotifier implements PasswordResetNotifier {
  private readonly logger = new Logger(LoggingPasswordResetNotifier.name);
  private readonly webOrigin: string;

  constructor(config: ConfigService) {
    this.webOrigin = config.get<string>('WEB_ORIGIN', DEFAULT_WEB_ORIGIN);
  }

  async notify(notification: PasswordResetNotification): Promise<void> {
    this.logger.log(
      `${this.webOrigin}/reset-password?token=${notification.rawToken}`,
    );
  }
}
