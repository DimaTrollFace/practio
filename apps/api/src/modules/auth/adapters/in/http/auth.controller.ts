import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import type { AccessTokenClaims } from '../../../application/ports/out/access-token-reader';
import { GetCurrentUserUseCase } from '../../../application/use-cases/get-current-user.use-case';
import { LoginUseCase } from '../../../application/use-cases/login.use-case';
import { LogoutUseCase } from '../../../application/use-cases/logout.use-case';
import { RequestPasswordResetUseCase } from '../../../application/use-cases/request-password-reset.use-case';
import { ResetPasswordUseCase } from '../../../application/use-cases/reset-password.use-case';
import { RotateRefreshTokenUseCase } from '../../../application/use-cases/rotate-refresh-token.use-case';
import { InvalidRefreshTokenError } from '../../../domain/errors/invalid-refresh-token.error';
import { AuthExceptionFilter } from './auth-exception.filter';
import { CurrentUser } from '../../../../../shared/current-user';
import { Public } from '../../../../../shared/public.decorator';
import { AuthErrorResponseDto } from './dto/auth-error.response.dto';
import { CurrentUserResponseDto } from './dto/current-user.response.dto';
import { ForgotPasswordRequestDto } from './dto/forgot-password.request.dto';
import {
  FORGOT_PASSWORD_RESPONSE_MESSAGE,
  ForgotPasswordResponseDto,
} from './dto/forgot-password.response.dto';
import { LoginRequestDto } from './dto/login.request.dto';
import { ResetPasswordRequestDto } from './dto/reset-password.request.dto';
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
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly requestPasswordResetUseCase: RequestPasswordResetUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly rotateRefreshTokenUseCase: RotateRefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getCurrentUserUseCase: GetCurrentUserUseCase,
    private readonly config: ConfigService,
  ) {}

  @Get('me')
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
  @Public()
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @SkipThrottle({ 'reset-email': true, 'reset-ip': true })
  @Throttle({ 'login-email': { getTracker: loginTracker } })
  @ApiOkResponse({
    type: LoginResponseDto,
    description:
      'Access token in the body. Refresh token is set as an httpOnly cookie.',
  })
  @ApiUnauthorizedResponse({
    type: AuthErrorResponseDto,
    description: 'Invalid credentials',
  })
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

  @Post('forgot-password')
  @Public()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseGuards(ThrottlerGuard)
  @SkipThrottle({ 'login-email': true, 'login-ip': true })
  @Throttle({ 'reset-email': { getTracker: loginTracker } })
  @ApiAcceptedResponse({
    type: ForgotPasswordResponseDto,
    description: 'The same response whether or not the account exists.',
  })
  @ApiTooManyRequestsResponse({ description: 'Too Many Requests' })
  forgotPassword(
    @Body() body: ForgotPasswordRequestDto,
  ): ForgotPasswordResponseDto {
    // Not awaited. A known email writes a token and sends a notification, an
    // unknown one does neither, so waiting would let response time reveal
    // whether the account exists.
    void this.requestPasswordResetUseCase
      .execute(body)
      .catch((error: unknown) => {
        // No email or token in the log line.
        this.logger.error(
          'Password reset request failed',
          error instanceof Error ? error.stack : undefined,
        );
      });

    return { message: FORGOT_PASSWORD_RESPONSE_MESSAGE };
  }

  @Post('reset-password')
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(ThrottlerGuard)
  @SkipThrottle({
    'login-email': true,
    'login-ip': true,
    'reset-email': true,
  })
  @ApiNoContentResponse({
    description: 'Password updated. No access token and no refresh cookie.',
  })
  @ApiBadRequestResponse({
    type: AuthErrorResponseDto,
    description:
      'Invalid or expired reset token, or the password is unchanged.',
  })
  @ApiTooManyRequestsResponse({ description: 'Too Many Requests' })
  async resetPassword(@Body() body: ResetPasswordRequestDto): Promise<void> {
    await this.resetPasswordUseCase.execute(body);
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: LoginResponseDto,
    description:
      'New access token in the body. The refresh token cookie is rotated.',
  })
  @ApiUnauthorizedResponse({
    type: AuthErrorResponseDto,
    description: 'Invalid refresh token',
  })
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
  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({
    description:
      'Refresh session revoked and the refresh token cookie cleared.',
  })
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const refreshToken = request.cookies[REFRESH_TOKEN_COOKIE];
    await this.logoutUseCase.execute(
      typeof refreshToken === 'string' && refreshToken
        ? refreshToken
        : undefined,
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
