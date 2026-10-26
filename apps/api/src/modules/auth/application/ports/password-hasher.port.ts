export abstract class PasswordHasherPort {
  abstract compare(password: string, hash: string): Promise<boolean>;
}
