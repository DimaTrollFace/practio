import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app/app.module';
import { parseTrustProxy } from './app/trust-proxy';
import { Environment, NodeEnvironment } from './shared/config/environment';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // On SIGTERM (docker stop, a deploy) Nest stops taking requests and closes
  // the database pool before the process exits.
  app.enableShutdownHooks();
  const config = app.get<ConfigService<Environment, true>>(ConfigService);
  // Behind a reverse proxy, req.ip (and so every per-IP rate limit) must be
  // the client's address, not the proxy's.
  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  app.set('trust proxy', parseTrustProxy(trustProxy));
  app.use(cookieParser());
  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger maps every route, so production does not serve it.
  const nodeEnvironment = config.get('NODE_ENV', { infer: true });
  const isSwaggerEnabled = nodeEnvironment !== NodeEnvironment.Production;
  if (isSwaggerEnabled) {
    setupSwagger(app);
  }

  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  await signalNxReady(app.getHttpServer());
  Logger.log(`🚀 Application: http://localhost:${port}/${globalPrefix}`);
  if (isSwaggerEnabled) {
    Logger.log(`Swagger: http://localhost:${port}/${globalPrefix}/docs`);
  }
}

function setupSwagger(app: NestExpressApplication): void {
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Practio API')
    .setDescription('HTTP API for Practio')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, swaggerConfig),
    {
      useGlobalPrefix: true,
    },
  );
}

// Set when Nx waits for this server to be ready.
async function signalNxReady(server: unknown): Promise<void> {
  if (!process.env.NX_READY_SIGNAL_SOCKET) return;

  try {
    // Function keeps TypeScript and bundlers from rewriting or bundling the import.
    const load = new Function('s', 'return import(s)') as (
      s: string,
    ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
    (await load('@nx/js/ready-signal')).emitReadySignal(server);
  } catch {
    // @nx/js isn't installed
  }
}

bootstrap();
