import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  ACCESS_TOKEN_READER,
  type AccessTokenClaims,
  type AccessTokenReader,
} from '../../../application/ports/out/access-token-reader';
import { IS_PUBLIC_KEY } from '../../../../../shared/public.decorator';

type RequestWithAccessToken = Request & { user?: AccessTokenClaims };

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    @Inject(ACCESS_TOKEN_READER)
    private readonly accessTokens: AccessTokenReader,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithAccessToken>();
    const token = bearerToken(request.headers.authorization);
    if (!token) throw new UnauthorizedException();

    const claims = await this.accessTokens.readAccess(token);
    if (!claims) throw new UnauthorizedException();

    request.user = claims;
    return true;
  }
}

function bearerToken(header: string | string[] | undefined): string | null {
  if (typeof header !== 'string') return null;

  const [scheme, token, ...rest] = header.split(' ');
  const isBearer = scheme === 'Bearer';
  const hasSinglePart = rest.length === 0;
  const isValid = isBearer && Boolean(token) && hasSinglePart;
  if (!isValid) return null;

  return token;
}
