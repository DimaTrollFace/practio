import { UserNotFoundError } from '../../domain/errors/user-not-found.error';
import { UserLookup } from '../ports/out/user-lookup';

export interface CurrentUser {
  id: string;
  email: string;
}

export class GetCurrentUserUseCase {
  constructor(private readonly userLookup: UserLookup) {}

  async execute(userId: string): Promise<CurrentUser> {
    const user = await this.userLookup.findById(userId);
    if (!user) throw new UserNotFoundError();

    return { id: user.id, email: user.email };
  }
}
