import {
  Body,
  Controller,
  Get,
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
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import type { AccessTokenClaims } from '../../../application/ports/out/access-token-reader';
import { GetCurrentUserUseCase } from '../../../application/use-cases/get-current-user.use-case';
import { LoginUseCase } from '../../../application/use-cases/login.use-case';
import { LogoutUseCase } from '../../../application/use-cases/logout.use-case';
import { RotateRefreshTokenUseCase } from '../../../application/use-cases/rotate-refresh-token.use-case';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { AccessTokenGuard } from './access-token.guard';
import { AuthExceptionFilter } from './auth-exception.filter';
import { CurrentUser } from './current-user.decorator';
import { CurrentUserResponseDto } from './dto/current-user.response.dto';
import { LoginRequestDto } from './dto/login.request.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { loginTracker } from './login-throttler';

const REFRESH_TOKEN_COOKIE = 'refreshToken';

interface SetRefreshCookieInput {
  response: Response;
  refreshToken: string;
  expiresAt: Date;
}

@ApiTags('auth')
@UseFilters(AuthExceptionFilter)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly rotateRefreshTokenUseCase: RotateRefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('me')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiOkResponse({
    type: CurrentUserResponseDto,
    description: 'The account stored for the access token.',
  })
  @ApiUnauthorizedResponse({
    description:
      'Missing or invalid access token, or the account no longer exists.',
  })
  me(
    @CurrentUser() claims: AccessTokenClaims,
  ): Promise<CurrentUserResponseDto> {
    return this.getCurrentUserUseCase.execute(claims.userId);
  }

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
    this.setRefreshCookie({
      response,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.refreshTokenExpiresAt,
    });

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
    this.setRefreshCookie({
      response,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.refreshTokenExpiresAt,
    });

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

  private setRefreshCookie(input: SetRefreshCookieInput): void {
    input.response.cookie(
      REFRESH_TOKEN_COOKIE,
      input.refreshToken,
      this.refreshCookieOptions(input.expiresAt),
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
