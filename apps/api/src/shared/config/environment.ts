import {
  plainToInstance,
  Transform,
  TransformFnParams,
  Type,
} from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUrl,
  ValidateBy,
  ValidateIf,
  validateSync,
  ValidationArguments,
  ValidationError,
} from 'class-validator';

export enum NodeEnvironment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

// An empty value in .env (`SMTP_HOST=`) means "not set".
function emptyToUndefined({ value }: TransformFnParams): unknown {
  if (value === '') return undefined;

  return value;
}

// Reads "true" / "false". Anything else is left for @IsBoolean to reject.
function parseBoolean({ value }: TransformFnParams): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;

  return value;
}

function checkIsSmtpUserSet(environment: Environment): boolean {
  return environment.SMTP_USER !== undefined;
}

// `openssl rand -hex 32` gives 64 characters, well above this.
export const MIN_PRODUCTION_SECRET_LENGTH = 32;

function checkIsSecretLongEnough(
  value: unknown,
  args: ValidationArguments,
): boolean {
  const environment = args.object as Environment;
  const isProduction = environment.NODE_ENV === NodeEnvironment.Production;
  if (!isProduction) return true;
  if (typeof value !== 'string') return false;

  return value.length >= MIN_PRODUCTION_SECRET_LENGTH;
}

// A short signing secret can be guessed offline from any token. Development
// and tests accept any non-empty string, so only production checks the length.
function IsProductionSecret(): PropertyDecorator {
  return ValidateBy({
    name: 'isProductionSecret',
    validator: {
      validate: checkIsSecretLongEnough,
      defaultMessage: (args) =>
        `${args?.property} must be at least ${MIN_PRODUCTION_SECRET_LENGTH} characters in production`,
    },
  });
}

// The connection settings. The migration CLI and the seed check only these.
export class DatabaseEnvironment {
  @IsString()
  @IsNotEmpty()
  DB_HOST = 'localhost';

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  DB_PORT = 5432;

  @IsString()
  @IsNotEmpty()
  DB_USER = 'practio';

  @IsString()
  DB_PASSWORD = 'practio';

  @IsString()
  @IsNotEmpty()
  DB_NAME = 'practio';
}

// Every variable the API reads, with its default. Checked once at startup.
export class Environment extends DatabaseEnvironment {
  @IsEnum(NodeEnvironment)
  NODE_ENV: NodeEnvironment = NodeEnvironment.Development;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  PORT = 3000;

  // Parsed by parseTrustProxy: unset, true/false, a hop count or a list.
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  TRUST_PROXY?: string;

  @IsString()
  @IsNotEmpty()
  @IsProductionSecret()
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  @IsProductionSecret()
  JWT_REFRESH_SECRET!: string;

  @IsUrl({ require_tld: false, require_protocol: true })
  WEB_ORIGIN = 'http://localhost:4200';

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  PASSWORD_RESET_TTL_SECONDS = 1800;

  // Requests per caller per minute, on every route. The e2e server raises it:
  // every test runs as a few users from one IP.
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  THROTTLE_DEFAULT_LIMIT = 120;

  // Requests per IP per 15 minutes, for login and for reset. The e2e server
  // raises it too. Per-email limits stay fixed.
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  THROTTLE_IP_LIMIT = 20;

  // Unset: reset links are logged instead of mailed.
  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @Type(() => Number)
  @IsInt()
  @IsPositive()
  SMTP_PORT = 587;

  @Transform(parseBoolean)
  @IsBoolean()
  SMTP_SECURE = false;

  @Transform(emptyToUndefined)
  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @Transform(emptyToUndefined)
  @ValidateIf(checkIsSmtpUserSet)
  @IsString()
  @IsNotEmpty()
  SMTP_PASSWORD?: string;

  @IsString()
  @IsNotEmpty()
  MAIL_FROM = 'Practio <no-reply@practio.dev>';
}

// Inject it as ConfigService<Environment, true> (written out, not through a
// type alias, so Nest still sees the ConfigService class) and read values with
// config.get(key, { infer: true }).

// For ConfigModule.forRoot({ validate }). Converts the raw strings, fills
// in defaults and throws one error that lists every invalid variable.
export function validateEnvironment(raw: Record<string, unknown>): Environment {
  return validate({ schema: Environment, raw });
}

// For code that runs outside Nest, such as the migration CLI and the seed.
export function validateDatabaseEnvironment(
  raw: Record<string, unknown>,
): DatabaseEnvironment {
  return validate({ schema: DatabaseEnvironment, raw });
}

interface ValidateInput<T extends object> {
  schema: new () => T;
  raw: Record<string, unknown>;
}

function validate<T extends object>({ schema, raw }: ValidateInput<T>): T {
  const environment = plainToInstance(schema, raw, {
    exposeDefaultValues: true,
  });
  const errors = validateSync(environment);
  if (errors.length === 0) return environment;

  const details = errors.map(describeError).join('\n');
  throw new Error(`Invalid environment variables:\n${details}`);
}

function describeError(error: ValidationError): string {
  const constraints = Object.values(error.constraints ?? {});

  return `- ${error.property}: ${constraints.join('; ')}`;
}
