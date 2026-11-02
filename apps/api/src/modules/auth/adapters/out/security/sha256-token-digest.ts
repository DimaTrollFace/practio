import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { TokenDigest } from '../../../application/ports/out/token-digest';

// Stored form of a refresh token. The raw token never goes in the database.
@Injectable()
export class Sha256TokenDigest implements TokenDigest {
  hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
