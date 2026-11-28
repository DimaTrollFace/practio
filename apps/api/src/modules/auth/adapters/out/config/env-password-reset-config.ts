import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Environment } from '../../../../../shared/config/environment';
import { PasswordResetConfig } from '../../../application/ports/out/password-reset-config';

@Injectable()
export class EnvPasswordResetConfig implements PasswordResetConfig {
  private readonly ttl: number;

  constructor(config: ConfigService<Environment, true>) {
    this.ttl = config.get('PASSWORD_RESET_TTL_SECONDS', { infer: true });
  }

  ttlSeconds(): number {
    return this.ttl;
  }
}
