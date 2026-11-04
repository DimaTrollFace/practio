import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { LoginUseCase } from '../../../application/use-cases/login.use-case';
import { LogoutUseCase } from '../../../application/use-cases/logout.use-case';
import { RotateRefreshTokenUseCase } from '../../../application/use-cases/rotate-refresh-token.use-case';
import { AuthExceptionFilter } from './auth-exception.filter';
import { LoginRequestDto } from './dto/login.request.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { loginTracker } from './login-throttler';

const REFRESH_TOKEN_COOKIE = 'refreshToken';

@ApiTags('auth')
@UseFilters(AuthExceptionFilter)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly rotateRefreshTokenUseCase: RotateRefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly config: ConfigService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ 'login-email': { getTracker: loginTracker } })
  @ApiOkResponse({
    type: LoginResponseDto,
    description:
      'Access token in the body. Refresh token is set as an httpOnly cookie.',
  })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  @ApiTooManyRequestsResponse({ description: 'Too Many Requests' })
  async login(
    @Body() body: LoginRequestDto,
    // passthrough leaves the returned body to Nest; this handler only sets the cookie.
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const tokens = await this.loginUseCase.execute(body);
    this.setRefreshCookie(response, tokens.refreshToken, tokens.refreshTokenExpiresAt);

    return { accessToken: tokens.accessToken };
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: LoginResponseDto,
    description:
      'New access token in the body. The refresh token cookie is rotated.',
  })
  @ApiUnauthorizedResponse({ description: 'Invalid refresh token' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const refreshToken = request.cookies[REFRESH_TOKEN_COOKIE];
    if (typeof refreshToken !== 'string' || !refreshToken) {
      throw new InvalidRefreshTokenError();
    }

    const tokens = await this.rotateRefreshTokenUseCase.execute(refreshToken);
    this.setRefreshCookie(response, tokens.refreshToken, tokens.refreshTokenExpiresAt);

    return { accessToken: tokens.accessToken };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description: 'Refresh session revoked and the refresh token cookie cleared.',
  })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const refreshToken = request.cookies[REFRESH_TOKEN_COOKIE];
    await this.logoutUseCase.execute(
      typeof refreshToken === 'string' && refreshToken ? refreshToken : undefined,
    );
    this.clearRefreshCookie(response);
  }

  private setRefreshCookie(
    response: Response,
    refreshToken: string,
    expiresAt: Date,
  ): void {
    response.cookie(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      this.refreshCookieOptions(expiresAt),
    );
  }

  private clearRefreshCookie(response: Response): void {
    response.clearCookie(REFRESH_TOKEN_COOKIE, this.refreshCookieBaseOptions());
  }

  private refreshCookieOptions(expiresAt: Date): CookieOptions {
    return {
      ...this.refreshCookieBaseOptions(),
      maxAge: Math.max(0, expiresAt.getTime() - Date.now()),
    };
  }

  private refreshCookieBaseOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      // Browser sends the cookie to /api/auth, including refresh and logout.
      path: '/api/auth',
    };
  }
}
