import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordResetConfig } from '../../../application/ports/out/password-reset-config';

const DEFAULT_TTL_SECONDS = 1800;

@Injectable()
export class EnvPasswordResetConfig implements PasswordResetConfig {
  private readonly ttl: number;

  constructor(config: ConfigService) {
    this.ttl = this.readTtl(config);
  }

  ttlSeconds(): number {
    return this.ttl;
  }

  private readTtl(config: ConfigService): number {
    const configured = config.get(
      'PASSWORD_RESET_TTL_SECONDS',
      DEFAULT_TTL_SECONDS,
    );
    const ttlSeconds = Number(configured);
    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error('PASSWORD_RESET_TTL_SECONDS must be a positive integer');
    }

    return ttlSeconds;
  }
}
