import { InvalidCredentialsError } from '../../domain/errors/invalid-credentials.error';
import { AuthTokens } from '../../domain/value-objects/auth-tokens';
import { PasswordHasher } from '../ports/out/password-hasher';
import { TokenIssuer } from '../ports/out/token-issuer';
import { UserRepository } from '../ports/out/user.repository';

export interface LoginCommand {
  email: string;
  password: string;
}

export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenIssuer: TokenIssuer,
  ) {}

  async execute(command: LoginCommand): Promise<AuthTokens> {
    const user = await this.userRepository.findByEmail(command.email);

    if (!user) throw new InvalidCredentialsError();

    const isPasswordValid = await this.passwordHasher.compare(
      command.password,
      user.passwordHash,
    );

    if (!isPasswordValid) throw new InvalidCredentialsError();

    return this.tokenIssuer.issue(user);
  }
}
