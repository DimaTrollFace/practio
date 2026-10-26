import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthTokens } from '../../domain/auth-tokens';
import { PasswordHasherPort } from '../ports/password-hasher.port';
import { TokenIssuerPort } from '../ports/token-issuer.port';
import { UserRepositoryPort } from '../ports/user-repository.port';

export interface LoginCommand {
  email: string;
  password: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepositoryPort,
    private readonly passwordHasher: PasswordHasherPort,
    private readonly tokenIssuer: TokenIssuerPort,
  ) {}

  async execute(command: LoginCommand): Promise<AuthTokens> {
    const user = await this.userRepository.findByEmail(command.email);

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isPasswordValid = await this.passwordHasher.compare(
      command.password,
      user.passwordHash,
    );

    if (!isPasswordValid) throw new UnauthorizedException('Invalid credentials');

    return this.tokenIssuer.issue(user);
  }
}
